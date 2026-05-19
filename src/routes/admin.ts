import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { eq, count } from 'drizzle-orm';
import { createDb } from '@/db';
import { users, activities, projects, memberCards, memberTracks } from '@smauii/db/schema';
import { approveUserSchema, updateUserSchema } from '@smauii/validation';
import { ok, err } from '@/lib/response';
import { requireMaintainer } from '@/middleware/auth';
import type { CloudflareBindings } from '@/types';

const admin = new Hono<{ Bindings: CloudflareBindings }>();

admin.get('/stats', requireMaintainer, async (c) => {
  const db = createDb(c.env);

  const [totalUsers] = await db.select({ value: count() }).from(users);
  const [activeUsers] = await db.select({ value: count() }).from(users).where(eq(users.status, 'active'));
  const [pendingUsers] = await db.select({ value: count() }).from(users).where(eq(users.status, 'pending'));
  const [totalProjects] = await db.select({ value: count() }).from(projects);
  const [totalActivities] = await db.select({ value: count() }).from(activities);

  return ok(c, {
    users: {
      total: totalUsers.value,
      active: activeUsers.value,
      pending: pendingUsers.value,
    },
    projects: totalProjects.value,
    activities: totalActivities.value,
  });
});

admin.post('/approve', requireMaintainer, zValidator('json', approveUserSchema), async (c) => {
  const maintainer = c.get('user');
  const { userId, action } = c.req.valid('json');
  const db = createDb(c.env);

  const user = await db.query.users.findFirst({
    where: eq(users.id, userId),
  });

  if (!user) {
    return err(c, 'User tidak ditemukan', 404, { code: 'NOT_FOUND' });
  }

  if (user.status !== 'pending') {
    return err(c, 'User sudah diproses sebelumnya', 409, { code: 'ALREADY_PROCESSED' });
  }

  const now = Date.now();

  if (action === 'approve') {
    await db.update(users).set({
      status: 'active',
      approvedAt: now,
      approvedBy: maintainer.sub,
    }).where(eq(users.id, userId));

    const { nanoid } = await import('nanoid');
    await db.insert(memberCards).values({
      id: nanoid(),
      userId,
      cardNumber: `SMAUII-${user.nis}`,
      qrCode: `SMAUII-${user.nis}`,
      issuedAt: now,
    });

    return ok(c, { message: 'User berhasil disetujui', userId });
  }

  await db.update(users).set({
    status: 'inactive',
    approvedAt: now,
    approvedBy: maintainer.sub,
  }).where(eq(users.id, userId));

  return ok(c, { message: 'User ditolak', userId });
});

admin.patch('/users/:id', requireMaintainer, zValidator('json', updateUserSchema.omit({ userId: true })), async (c) => {
  const targetId = c.req.param('id');
  const body = c.req.valid('json');
  const db = createDb(c.env);

  const existing = await db.query.users.findFirst({
    where: eq(users.id, targetId),
  });

  if (!existing) {
    return err(c, 'User tidak ditemukan', 404, { code: 'NOT_FOUND' });
  }

  const set: Record<string, unknown> = {};
  if (body.role !== undefined) set.role = body.role;
  if (body.status !== undefined) set.status = body.status;
  if (body.name !== undefined) set.name = body.name;
  if (body.email !== undefined) set.email = body.email;
  if (body.class !== undefined) set.class = body.class;

  const [updated] = await db.update(users)
    .set(set)
    .where(eq(users.id, targetId))
    .returning({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      status: users.status,
      class: users.class,
    });

  return ok(c, updated);
});

admin.delete('/users/:id', requireMaintainer, async (c) => {
  const targetId = c.req.param('id');
  const db = createDb(c.env);

  const existing = await db.query.users.findFirst({
    where: eq(users.id, targetId),
  });

  if (!existing) {
    return err(c, 'User tidak ditemukan', 404, { code: 'NOT_FOUND' });
  }

  await db.delete(memberTracks).where(eq(memberTracks.userId, targetId));
  await db.delete(memberCards).where(eq(memberCards.userId, targetId));
  await db.delete(activities).where(eq(activities.userId, targetId));
  await db.delete(projects).where(eq(projects.userId, targetId));
  await db.delete(users).where(eq(users.id, targetId));

  return ok(c, { success: true });
});

export default admin;
