import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { ok, err } from '@/lib/response';
import { requireMaintainer } from '@/middleware/auth';
import { SlimsAdapter, MockAdapter } from '@smauii/adapters';
import type { CloudflareBindings } from '@/types';

const verifySchema = z.object({
  nis: z.string().min(1, 'NIS harus diisi'),
});

const searchSchema = z.object({
  q: z.string().min(2, 'Query minimal 2 karakter'),
  limit: z.coerce.number().min(1).max(100).optional().default(20),
});

const slims = new Hono<{ Bindings: CloudflareBindings }>();

function getAdapter(env: CloudflareBindings) {
  if (env.SLIMS_API_URL && env.SLIMS_API_KEY) {
    return new SlimsAdapter({
      apiUrl: env.SLIMS_API_URL,
      apiKey: env.SLIMS_API_KEY,
    });
  }
  return new MockAdapter();
}

slims.post('/verify', zValidator('json', verifySchema), async (c) => {
  const { nis } = c.req.valid('json');
  const adapter = getAdapter(c.env);

  try {
    const member = await adapter.verifyMember(nis);

    if (!member.found) {
      return err(c, 'NIS tidak ditemukan', 404, { code: 'MEMBER_NOT_FOUND' });
    }

    return ok(c, {
      found: true,
      nis: member.nis,
      nisn: member.nisn,
      name: member.name,
      email: member.email,
      class: member.class,
      gender: member.gender,
      birthDate: member.birthDate,
      phone: member.phone,
      memberType: member.memberType,
      expireDate: member.expireDate,
      isExpired: member.isExpired,
      isPending: member.isPending,
    });
  } catch (error) {
    console.error('SLiMS verify error:', error);
    return err(c, 'Gagal menghubungi database', 500, { code: 'SLIMS_ERROR' });
  }
});

slims.get('/search', zValidator('query', searchSchema), async (c) => {
  const { q, limit } = c.req.valid('query');
  const adapter = getAdapter(c.env);

  try {
    const result = await adapter.searchMembers(q, limit);
    return ok(c, result);
  } catch (error) {
    console.error('SLiMS search error:', error);
    return err(c, 'Gagal mencari data', 500, { code: 'SLIMS_ERROR' });
  }
});

slims.get('/top-visitors', async (c) => {
  const limit = parseInt(c.req.query('limit') || '10', 10);
  const adapter = getAdapter(c.env);

  try {
    const visitors = await adapter.getTopVisitors(limit);
    return ok(c, { visitors });
  } catch (error) {
    console.error('SLiMS top-visitors error:', error);
    return err(c, 'Gagal mengambil data', 500, { code: 'SLIMS_ERROR' });
  }
});

export default slims;
