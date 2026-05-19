import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { eq, desc } from 'drizzle-orm';
import { createDb } from '@/db';
import { announcements } from '@smauii/db/schema';
import { createAnnouncementSchema, updateAnnouncementSchema } from '@smauii/validation';
import { ok, err } from '@/lib/response';
import { requireMaintainer } from '@/middleware/auth';
import type { CloudflareBindings } from '@/types';

const announcementsRoutes = new Hono<{ Bindings: CloudflareBindings }>();

announcementsRoutes.get('/', async (c) => {
  const db = createDb(c.env);

  const all = await db.query.announcements.findMany({
    orderBy: desc(announcements.isPinned),
    with: {
      creator: {
        columns: {
          id: true,
          name: true,
        },
      },
    },
  });

  return ok(c, all);
});

announcementsRoutes.post('/', requireMaintainer, zValidator('json', createAnnouncementSchema), async (c) => {
  const user = c.get('user');
  const body = c.req.valid('json');
  const db = createDb(c.env);

  const { nanoid } = await import('nanoid');
  const now = Date.now();

  const [announcement] = await db.insert(announcements).values({
    id: nanoid(),
    title: body.title,
    content: body.content,
    createdBy: user.sub,
    createdAt: now,
  }).returning();

  return ok(c, announcement, 201);
});

announcementsRoutes.patch('/:id', requireMaintainer, zValidator('json', updateAnnouncementSchema), async (c) => {
  const announcementId = c.req.param('id');
  const body = c.req.valid('json');
  const db = createDb(c.env);

  const existing = await db.query.announcements.findFirst({
    where: eq(announcements.id, announcementId),
  });

  if (!existing) {
    return err(c, 'Pengumuman tidak ditemukan', 404, { code: 'NOT_FOUND' });
  }

  const set: Record<string, unknown> = {};
  if (body.title !== undefined) set.title = body.title;
  if (body.content !== undefined) set.content = body.content;
  if (body.isPinned !== undefined) {
    set.isPinned = body.isPinned ? 1 : 0;
  }

  const [updated] = await db.update(announcements)
    .set(set)
    .where(eq(announcements.id, announcementId))
    .returning();

  return ok(c, updated);
});

announcementsRoutes.delete('/:id', requireMaintainer, async (c) => {
  const announcementId = c.req.param('id');
  const db = createDb(c.env);

  const existing = await db.query.announcements.findFirst({
    where: eq(announcements.id, announcementId),
  });

  if (!existing) {
    return err(c, 'Pengumuman tidak ditemukan', 404, { code: 'NOT_FOUND' });
  }

  await db.delete(announcements).where(eq(announcements.id, announcementId));

  return ok(c, { success: true });
});

export default announcementsRoutes;
