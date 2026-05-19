import { Hono } from 'hono';
import { eq } from 'drizzle-orm';
import { createDb } from '@/db';
import { users } from '@smauii/db/schema';
import { ok, err } from '@/lib/response';
import { requireAuth } from '@/middleware/auth';
import type { CloudflareBindings } from '@/types';

const githubContributions = new Hono<{ Bindings: CloudflareBindings }>();

githubContributions.get('/', requireAuth, async (c) => {
  const user = c.get('user');
  const db = createDb(c.env);

  const u = await db.query.users.findFirst({
    where: eq(users.id, user.sub),
    columns: { githubUsername: true },
  });

  if (!u?.githubUsername) {
    return err(c, 'GitHub username belum diatur', 400, { code: 'NO_GITHUB_USERNAME' });
  }

  try {
    const res = await fetch(
      `https://github-contributions-api.deno.dev/${encodeURIComponent(u.githubUsername)}.json`
    );

    if (!res.ok) {
      return err(c, 'Gagal mengambil data kontribusi', 500, { code: 'GITHUB_API_ERROR' });
    }

    const data = await res.json();
    return ok(c, data);
  } catch (error) {
    console.error('GitHub contributions error:', error);
    return err(c, 'Gagal mengambil data kontribusi', 500, { code: 'GITHUB_API_ERROR' });
  }
});

export default githubContributions;
