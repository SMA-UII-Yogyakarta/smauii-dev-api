import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { eq } from 'drizzle-orm';
import { createDb } from '@/db';
import { projects } from '@smauii/db/schema';
import { createProjectSchema, updateProjectSchema } from '@smauii/validation';
import { ok, err } from '@/lib/response';
import { requireAuth, requireActive } from '@/middleware/auth';
import type { CloudflareBindings } from '@/types';

const projectsRoutes = new Hono<{ Bindings: CloudflareBindings }>();

projectsRoutes.get('/', async (c) => {
  const db = createDb(c.env);

  const all = await db.query.projects.findMany({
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

projectsRoutes.post('/', requireAuth, requireActive, zValidator('json', createProjectSchema), async (c) => {
  const user = c.get('user');
  const body = c.req.valid('json');
  const db = createDb(c.env);

  const { nanoid } = await import('nanoid');
  const now = Date.now();

  const [project] = await db.insert(projects).values({
    id: nanoid(),
    userId: user.sub,
    title: body.title,
    description: body.description ?? null,
    url: body.url || null,
    imageUrl: body.imageUrl || null,
    createdAt: now,
  }).returning();

  return ok(c, project, 201);
});

projectsRoutes.patch('/:id', requireAuth, requireActive, zValidator('json', updateProjectSchema), async (c) => {
  const user = c.get('user');
  const projectId = c.req.param('id');
  const body = c.req.valid('json');
  const db = createDb(c.env);

  const existing = await db.query.projects.findFirst({
    where: eq(projects.id, projectId),
  });

  if (!existing) {
    return err(c, 'Proyek tidak ditemukan', 404, { code: 'NOT_FOUND' });
  }

  if (existing.userId !== user.sub && user.role !== 'maintainer') {
    return err(c, 'Forbidden', 403, { code: 'FORBIDDEN' });
  }

  const [updated] = await db.update(projects)
    .set({
      ...(body.title !== undefined && { title: body.title }),
      ...(body.description !== undefined && { description: body.description || null }),
      ...(body.url !== undefined && { url: body.url || null }),
      ...(body.imageUrl !== undefined && { imageUrl: body.imageUrl || null }),
    })
    .where(eq(projects.id, projectId))
    .returning();

  return ok(c, updated);
});

projectsRoutes.delete('/:id', requireAuth, requireActive, async (c) => {
  const user = c.get('user');
  const projectId = c.req.param('id');
  const db = createDb(c.env);

  const existing = await db.query.projects.findFirst({
    where: eq(projects.id, projectId),
  });

  if (!existing) {
    return err(c, 'Proyek tidak ditemukan', 404, { code: 'NOT_FOUND' });
  }

  if (existing.userId !== user.sub && user.role !== 'maintainer') {
    return err(c, 'Forbidden', 403, { code: 'FORBIDDEN' });
  }

  await db.delete(projects).where(eq(projects.id, projectId));

  return ok(c, { success: true });
});

export default projectsRoutes;
