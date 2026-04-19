import type { Context } from 'hono';

/**
 * Response sukses — konsisten dengan format Astro SSR lama:
 * { data: T }
 */
export function ok<T>(c: Context, data: T, status: 200 | 201 = 200): Response {
  return c.json({ data }, status);
}

/**
 * Response error — konsisten dengan format Astro SSR lama:
 * { error: string, code?: string, details?: Record<string, string> }
 */
export function err(
  c: Context,
  message: string,
  status: 400 | 401 | 403 | 404 | 409 | 422 | 429 | 500,
  options?: { code?: string; details?: Record<string, string> }
): Response {
  return c.json(
    {
      error: message,
      ...(options?.code && { code: options.code }),
      ...(options?.details && { details: options.details }),
    },
    status
  );
}
