import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { eq, desc } from 'drizzle-orm';
import { createDb } from '@/db';
import { users, badges, userBadges } from '@smauii/db/schema';
import { updateProfileSchema } from '@smauii/validation';
import { ok, err } from '@/lib/response';
import { requireAuth } from '@/middleware/auth';
import type { CloudflareBindings } from '@/types';

const profile = new Hono<{ Bindings: CloudflareBindings }>();

profile.get('/', requireAuth, async (c) => {
  const user = c.get('user');
  const db = createDb(c.env);

  const u = await db.query.users.findFirst({
    where: eq(users.id, user.sub),
    with: {
      card: true,
      tracks: true,
    },
  });

  if (!u) {
    return err(c, 'User tidak ditemukan', 404, { code: 'NOT_FOUND' });
  }

  const userBadgesList = await db
    .select({
      id: userBadges.id,
      awardedAt: userBadges.awardedAt,
      metadata: userBadges.metadata,
      badge: {
        id: badges.id,
        name: badges.name,
        description: badges.description,
        icon: badges.icon,
        tier: badges.tier,
        category: badges.category,
        points: badges.points,
      },
    })
    .from(userBadges)
    .innerJoin(badges, eq(userBadges.badgeId, badges.id))
    .where(eq(userBadges.userId, user.sub))
    .orderBy(desc(userBadges.awardedAt));

  return ok(c, {
    id: u.id,
    nis: u.nis,
    nisn: u.nisn,
    name: u.name,
    email: u.email,
    githubUsername: u.githubUsername,
    avatarUrl: u.avatarUrl,
    class: u.class,
    role: u.role,
    status: u.status,
    badgeScore: u.badgeScore,
    joinedAt: u.joinedAt,
    card: u.card,
    tracks: u.tracks.map((t) => t.track),
    badges: userBadgesList,
  });
});

profile.patch(
  '/',
  requireAuth,
  zValidator('json', updateProfileSchema),
  async (c) => {
    const user = c.get('user');
    const body = c.req.valid('json');
    const db = createDb(c.env);

    const set: Record<string, unknown> = {};
    if (body.name !== undefined) set.name = body.name;
    if (body.githubUsername !== undefined) set.githubUsername = body.githubUsername || null;
    if (body.avatarUrl !== undefined) set.avatarUrl = body.avatarUrl || null;

    if (Object.keys(set).length === 0) {
      return ok(c, { message: 'Tidak ada perubahan' });
    }

    const [updated] = await db
      .update(users)
      .set(set)
      .where(eq(users.id, user.sub))
      .returning({
        id: users.id,
        name: users.name,
        email: users.email,
        githubUsername: users.githubUsername,
        avatarUrl: users.avatarUrl,
        role: users.role,
        status: users.status,
      });

    return ok(c, updated);
  }
);

export default profile;
