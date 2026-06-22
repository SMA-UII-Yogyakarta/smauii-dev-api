import { Hono } from 'hono';
import { eq, desc } from 'drizzle-orm';
import { createDb } from '@/db';
import { users, badges, userBadges } from '@smauii/db/schema';
import { ok } from '@/lib/response';
import type { CloudflareBindings } from '@/types';

const leaderboard = new Hono<{ Bindings: CloudflareBindings }>();

leaderboard.get('/', async (c) => {
  const db = createDb(c.env);
  const limit = Math.min(parseInt(c.req.query('limit') || '50', 10), 100);

  const [leaderboardList, allBadgesList, recentBadgesList] = await Promise.all([
    db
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
      .limit(limit),

    db.select().from(badges),

    db
      .select({
        userId: userBadges.userId,
        userName: users.name,
        badgeName: badges.name,
        badgeIcon: badges.icon,
        badgeTier: badges.tier,
        awardedAt: userBadges.awardedAt,
      })
      .from(userBadges)
      .innerJoin(users, eq(userBadges.userId, users.id))
      .innerJoin(badges, eq(userBadges.badgeId, badges.id))
      .orderBy(desc(userBadges.awardedAt))
      .limit(10)
  ]);

  return ok(c, {
    leaderboard: leaderboardList,
    allBadges: allBadgesList,
    recentBadges: recentBadgesList
  });
});

export default leaderboard;
