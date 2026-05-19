import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { eq, desc } from 'drizzle-orm';
import { createDb } from '@/db';
import { activities } from '@smauii/db/schema';
import { createActivitySchema } from '@smauii/validation';
import { ok, err } from '@/lib/response';
import { requireAuth, requireActive } from '@/middleware/auth';
import type { CloudflareBindings } from '@/types';

const activitiesRoutes = new Hono<{ Bindings: CloudflareBindings }>();

activitiesRoutes.get('/', async (c) => {
  const db = createDb(c.env);

  const all = await db.query.activities.findMany({
    orderBy: desc(activities.createdAt),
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

activitiesRoutes.post('/', requireAuth, requireActive, zValidator('json', createActivitySchema), async (c) => {
  const user = c.get('user');
  const body = c.req.valid('json');
  const db = createDb(c.env);

  const { nanoid } = await import('nanoid');
  const now = Date.now();

  const [activity] = await db.insert(activities).values({
    id: nanoid(),
    userId: user.sub,
    type: body.type,
    title: body.title,
    description: body.description ?? null,
    url: body.url ?? null,
    createdAt: now,
  }).returning();

  return ok(c, activity, 201);
});

activitiesRoutes.delete('/:id', requireAuth, requireActive, async (c) => {
  const user = c.get('user');
  const activityId = c.req.param('id');
  const db = createDb(c.env);

  const existing = await db.query.activities.findFirst({
    where: eq(activities.id, activityId),
  });

  if (!existing) {
    return err(c, 'Aktivitas tidak ditemukan', 404, { code: 'NOT_FOUND' });
  }

  if (existing.userId !== user.sub && user.role !== 'maintainer') {
    return err(c, 'Forbidden', 403, { code: 'FORBIDDEN' });
  }

  await db.delete(activities).where(eq(activities.id, activityId));

  return ok(c, { success: true });
});

export default activitiesRoutes;
