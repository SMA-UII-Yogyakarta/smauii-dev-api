import { Hono } from 'hono';
import { eq, desc } from 'drizzle-orm';
import { createDb } from '@/db';
import { users, projects } from '@smauii/db/schema';
import { ok } from '@/lib/response';
import type { CloudflareBindings } from '@/types';

const publicRoutes = new Hono<{ Bindings: CloudflareBindings }>();

publicRoutes.get('/members', async (c) => {
  const db = createDb(c.env);

  const activeMembers = await db.query.users.findMany({
    where: eq(users.status, 'active'),
    with: { tracks: true },
    orderBy: desc(users.badgeScore),
  });

  const result = activeMembers.map((u) => ({
    id: u.id,
    name: u.name,
    avatarUrl: u.avatarUrl,
    class: u.class,
    githubUsername: u.githubUsername,
    badgeScore: u.badgeScore,
    joinedAt: u.joinedAt,
    tracks: u.tracks.map((t) => t.track),
  }));

  return ok(c, result);
});

publicRoutes.get('/projects', async (c) => {
  const db = createDb(c.env);

  const all = await db.query.projects.findMany({
    orderBy: desc(projects.createdAt),
    with: {
      user: {
        columns: {
          id: true,
          name: true,
          githubUsername: true,
          avatarUrl: true,
        },
      },
    },
  });

  return ok(c, all);
});

export default publicRoutes;
