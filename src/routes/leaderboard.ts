import { Hono } from 'hono';
import { eq, desc } from 'drizzle-orm';
import { createDb } from '@/db';
import { users } from '@smauii/db/schema';
import { ok } from '@/lib/response';
import type { CloudflareBindings } from '@/types';

const leaderboard = new Hono<{ Bindings: CloudflareBindings }>();

leaderboard.get('/', async (c) => {
  const db = createDb(c.env);
  const limit = Math.min(parseInt(c.req.query('limit') || '50', 10), 100);

  const result = await db
    .select({
      id: users.id,
      name: users.name,
      avatarUrl: users.avatarUrl,
      class: users.class,
      badgeScore: users.badgeScore,
    })
    .from(users)
    .where(eq(users.status, 'active'))
    .orderBy(desc(users.badgeScore))
    .limit(limit);

  return ok(c, result);
});

export default leaderboard;
