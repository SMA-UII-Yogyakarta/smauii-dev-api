import { Hono } from 'hono';
import { createDb } from '@/db';
import { users, memberTracks } from '@smauii/db/schema';
import { ok } from '@/lib/response';
import { requireMaintainer } from '@/middleware/auth';
import type { CloudflareBindings } from '@/types';

const members = new Hono<{ Bindings: CloudflareBindings }>();

members.get('/', requireMaintainer, async (c) => {
  const db = createDb(c.env);

  const allUsers = await db.query.users.findMany({
    with: { tracks: true },
  });

  const result = allUsers.map((u) => ({
    id: u.id,
    nis: u.nis,
    nisn: u.nisn,
    name: u.name,
    email: u.email,
    githubUsername: u.githubUsername,
    class: u.class,
    role: u.role,
    status: u.status,
    badgeScore: u.badgeScore,
    joinedAt: u.joinedAt,
    approvedAt: u.approvedAt,
    tracks: u.tracks.map((t) => t.track),
  }));

  return ok(c, result);
});

export default members;
