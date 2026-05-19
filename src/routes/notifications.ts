import { Hono } from 'hono';
import { eq, desc } from 'drizzle-orm';
import { createDb } from '@/db';
import { notifications } from '@smauii/db/schema';
import { ok } from '@/lib/response';
import { requireAuth } from '@/middleware/auth';
import type { CloudflareBindings } from '@/types';

const notificationsRoutes = new Hono<{ Bindings: CloudflareBindings }>();

notificationsRoutes.get('/', requireAuth, async (c) => {
  const user = c.get('user');
  const db = createDb(c.env);

  const list = await db.query.notifications.findMany({
    where: eq(notifications.userId, user.sub),
    orderBy: desc(notifications.createdAt),
    limit: 50,
  });

  return ok(c, {
    notifications: list,
    unreadCount: list.filter((n) => !n.isRead).length,
  });
});

notificationsRoutes.post('/read', requireAuth, async (c) => {
  const user = c.get('user');
  const db = createDb(c.env);

  await db
    .update(notifications)
    .set({ isRead: 1 })
    .where(eq(notifications.userId, user.sub));

  return ok(c, { success: true });
});

export default notificationsRoutes;
