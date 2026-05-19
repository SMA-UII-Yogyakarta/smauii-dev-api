import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { eq, and, desc } from 'drizzle-orm';
import { createDb } from '@/db';
import { learningProgress, readingSessions } from '@smauii/db/schema';
import { readingSessionSchema } from '@smauii/validation';
import { ok, err } from '@/lib/response';
import { requireAuth, requireActive } from '@/middleware/auth';
import type { CloudflareBindings } from '@/types';

const progressSchema = z.object({
  slug: z.string().min(1, 'Slug harus diisi'),
});

const learn = new Hono<{ Bindings: CloudflareBindings }>();

learn.post(
  '/progress',
  requireAuth,
  requireActive,
  zValidator('json', progressSchema),
  async (c) => {
    const user = c.get('user');
    const { slug } = c.req.valid('json');
    const db = createDb(c.env);

    const existing = await db.query.learningProgress.findFirst({
      where: and(
        eq(learningProgress.userId, user.sub),
        eq(learningProgress.lessonSlug, slug)
      ),
    });

    if (existing) {
      return err(c, 'Lesson sudah ditandai selesai', 409, { code: 'ALREADY_COMPLETED' });
    }

    const { nanoid } = await import('nanoid');
    const [progress] = await db
      .insert(learningProgress)
      .values({
        id: nanoid(),
        userId: user.sub,
        lessonSlug: slug,
        completedAt: Date.now(),
      })
      .returning();

    return ok(c, progress, 201);
  }
);

learn.post(
  '/reading',
  requireAuth,
  requireActive,
  zValidator('json', readingSessionSchema),
  async (c) => {
    const user = c.get('user');
    const { slug, action, duration } = c.req.valid('json');
    const db = createDb(c.env);
    const now = Date.now();

    if (action === 'start') {
      const { nanoid } = await import('nanoid');
      const [session] = await db
        .insert(readingSessions)
        .values({
          id: nanoid(),
          userId: user.sub,
          lessonSlug: slug,
          startedAt: now,
        })
        .returning();

      return ok(c, session, 201);
    }

    const activeSessions = await db.query.readingSessions.findMany({
      where: and(
        eq(readingSessions.userId, user.sub),
        eq(readingSessions.lessonSlug, slug)
      ),
      orderBy: desc(readingSessions.startedAt),
      limit: 1,
    });

    const activeSession = activeSessions[0];
    if (activeSession && !activeSession.endedAt) {
      await db
        .update(readingSessions)
        .set({
          endedAt: now,
          duration: duration ?? Math.round((now - activeSession.startedAt) / 1000),
        })
        .where(eq(readingSessions.id, activeSession.id));
    }

    return ok(c, { success: true });
  }
);

export default learn;
