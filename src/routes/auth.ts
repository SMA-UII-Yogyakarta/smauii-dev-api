import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { eq, or } from 'drizzle-orm';
import { createDb } from '../db';
import { users, memberTracks } from '../db/schema';
import { generateToken } from '../lib/jwt';
import { hashPassword, verifyPassword } from '../lib/password';
import { ok, err } from '../lib/response';
import { requireAuth } from '../middleware/auth';
import type { CloudflareBindings } from '../types';

const auth = new Hono<{ Bindings: CloudflareBindings }>();

// ── Rate limiting sederhana via CF KV (opsional) ──────────────────────────────
// Untuk production: tambahkan KV binding "RATE_LIMIT" di wrangler.jsonc
// async function checkRateLimit(c, key, max = 10, windowSec = 60) { ... }

// POST /api/auth/register
auth.post(
  '/register',
  zValidator('json', z.object({
    nisn: z.string().min(1),
    nis: z.string().min(1),
    name: z.string().min(2),
    email: z.string().email(),
    password: z.string().min(8, 'Password minimal 8 karakter'),
    class: z.string().min(1, 'Kelas harus diisi'),
    tracks: z.array(z.string()).min(1, 'Pilih minimal 1 track'),
  })),
  async (c) => {
    const body = c.req.valid('json');
    const db = createDb(c.env);

    const existing = await db.query.users.findFirst({
      where: or(
        eq(users.nisn, body.nisn),
        eq(users.nis, body.nis),
        eq(users.email, body.email),
      ),
    });
    if (existing) {
      const field = existing.nisn === body.nisn ? 'NISN'
        : existing.nis === body.nis ? 'NIS' : 'Email';
      return err(c, `${field} sudah terdaftar`, 409, { code: 'DUPLICATE_USER' });
    }

    const { nanoid } = await import('nanoid');
    const passwordHash = await hashPassword(body.password);
    const now = Date.now();

    const [user] = await db.insert(users).values({
      id: nanoid(),
      nisn: body.nisn,
      nis: body.nis,
      name: body.name,
      email: body.email,
      passwordHash,
      class: body.class,
      role: 'member',
      status: 'pending',
      joinedAt: now,
    }).returning({ id: users.id, name: users.name, status: users.status });

    await db.insert(memberTracks).values(
      body.tracks.map(track => ({ id: nanoid(), userId: user.id, track, joinedAt: now }))
    );

    return ok(c, {
      message: 'Pendaftaran berhasil. Menunggu persetujuan maintainer.',
      user: { id: user.id, name: user.name, status: user.status },
    }, 201);
  }
);

// POST /api/auth/login
auth.post(
  '/login',
  zValidator('json', z.object({
    identifier: z.string().min(1, 'NISN, NIS, atau email harus diisi'),
    password: z.string().min(1, 'Password harus diisi'),
  })),
  async (c) => {
    const { identifier, password } = c.req.valid('json');
    const db = createDb(c.env);

    const user = await db.query.users.findFirst({
      where: or(
        eq(users.nisn, identifier),
        eq(users.nis, identifier),
        eq(users.email, identifier),
      ),
    });

    if (!user) {
      return err(c, 'NISN, NIS, atau email tidak ditemukan', 401, { code: 'USER_NOT_FOUND' });
    }

    if (!user.passwordHash) {
      return err(c, 'Akun ini belum diatur password. Hubungi maintainer.', 401, { code: 'NO_PASSWORD_SET' });
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      return err(c, 'Password salah', 401, { code: 'INVALID_PASSWORD' });
    }

    if (user.status === 'pending') {
      return err(c, 'Pendaftaran kamu masih dalam proses peninjauan', 403, { code: 'PENDING_APPROVAL' });
    }
    if (user.status === 'inactive') {
      return err(c, 'Akun kamu dinonaktifkan', 403, { code: 'INACTIVE_ACCOUNT' });
    }

    const token = await generateToken(
      {
        sub: user.id,
        name: user.name,
        email: user.email,
        nisn: user.nisn,
        role: user.role as 'member' | 'maintainer',
        status: user.status as 'active',
      },
      c.env.JWT_SECRET
    );

    return ok(c, {
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        nisn: user.nisn,
        role: user.role,
        status: user.status,
        githubUsername: user.githubUsername,
      },
    });
  }
);

// POST /api/auth/logout
// JWT stateless — client cukup hapus token
auth.post('/logout', (c) => {
  return ok(c, { success: true, message: 'Logout berhasil' });
});

// GET /api/auth/me
auth.get('/me', requireAuth, (c) => {
  const user = c.get('user');
  return ok(c, { user });
});

export default auth;
