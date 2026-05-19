import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { ok, err } from '@/lib/response';
import { requireAuth, requireActive } from '@/middleware/auth';
import type { CloudflareBindings } from '@/types';

const uploadSchema = z.object({
  image: z.string().min(1, 'Data gambar harus diisi'),
  filename: z.string().optional(),
});

const maxSize = 5 * 1024 * 1024;

const upload = new Hono<{ Bindings: CloudflareBindings }>();

upload.post(
  '/image',
  requireAuth,
  requireActive,
  zValidator('json', uploadSchema),
  async (c) => {
    const { image, filename } = c.req.valid('json');

    if (!image.startsWith('data:image/')) {
      return err(c, 'Format gambar tidak valid', 400, { code: 'INVALID_IMAGE' });
    }

    const matches = image.match(/^data:image\/(\w+);base64,/);
    if (!matches) {
      return err(c, 'Format base64 tidak valid', 400, { code: 'INVALID_BASE64' });
    }

    const ext = matches[1];
    const base64Data = image.replace(/^data:image\/\w+;base64,/, '');
    const buffer = Uint8Array.from(atob(base64Data), (c) => c.charCodeAt(0));

    if (buffer.length > maxSize) {
      return err(c, 'Ukuran gambar maksimal 5MB', 400, { code: 'IMAGE_TOO_LARGE' });
    }

    const { nanoid } = await import('nanoid');
    const id = nanoid();
    const name = filename || `${id}.${ext}`;

    return ok(
      c,
      {
        id,
        filename: name,
        size: buffer.length,
        mimeType: `image/${ext}`,
      },
      201
    );
  }
);

export default upload;
