import { cors } from 'hono/cors';
import type { MiddlewareHandler } from 'hono';
import type { CloudflareBindings } from '@/types';

/**
 * CORS middleware — baca allowed origins dari env var.
 * ALLOWED_ORIGINS = "https://lab.smauiiyk.sch.id,http://localhost:4321"
 */
export function createCors(): MiddlewareHandler<{ Bindings: CloudflareBindings }> {
  return async (c, next) => {
    const allowedOrigins = (c.env.ALLOWED_ORIGINS || 'http://localhost:4321')
      .split(',')
      .map((o: string) => o.trim())
      .filter(Boolean);

    const corsMiddleware = cors({
      origin: (origin) => {
        if (!origin) return allowedOrigins[0];
        return allowedOrigins.includes(origin) ? origin : allowedOrigins[0];
      },
      allowMethods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
      allowHeaders: ['Content-Type', 'Authorization'],
      exposeHeaders: ['Content-Length'],
      maxAge: 86400,
      credentials: false, // JWT via Authorization header, bukan cookie
    });

    return corsMiddleware(c, next);
  };
}
