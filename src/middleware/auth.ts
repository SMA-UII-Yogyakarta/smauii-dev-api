import type { MiddlewareHandler } from 'hono';
import { verifyToken, extractBearerToken } from '../lib/jwt';
import type { CloudflareBindings, JWTPayload } from '../types';

// Extend Hono context variables
declare module 'hono' {
  interface ContextVariableMap {
    user: JWTPayload;
  }
}

/**
 * Middleware: wajib login.
 * Set c.var.user dari JWT payload.
 */
export const requireAuth: MiddlewareHandler<{ Bindings: CloudflareBindings }> = async (c, next) => {
  const token = extractBearerToken(c.req.header('Authorization') ?? null);

  if (!token) {
    return c.json({ error: 'Unauthorized', code: 'MISSING_TOKEN' }, 401);
  }

  try {
    const payload = await verifyToken(token, c.env.JWT_SECRET);
    c.set('user', payload);
    await next();
  } catch {
    return c.json({ error: 'Token tidak valid atau sudah expired', code: 'INVALID_TOKEN' }, 401);
  }
};

/**
 * Middleware: wajib login + role maintainer.
 */
export const requireMaintainer: MiddlewareHandler<{ Bindings: CloudflareBindings }> = async (c, next) => {
  const token = extractBearerToken(c.req.header('Authorization') ?? null);

  if (!token) {
    return c.json({ error: 'Unauthorized', code: 'MISSING_TOKEN' }, 401);
  }

  try {
    const payload = await verifyToken(token, c.env.JWT_SECRET);
    if (payload.role !== 'maintainer') {
      return c.json({ error: 'Forbidden', code: 'FORBIDDEN' }, 403);
    }
    c.set('user', payload);
    await next();
  } catch {
    return c.json({ error: 'Token tidak valid atau sudah expired', code: 'INVALID_TOKEN' }, 401);
  }
};

/**
 * Middleware: wajib login + status active.
 */
export const requireActive: MiddlewareHandler<{ Bindings: CloudflareBindings }> = async (c, next) => {
  const token = extractBearerToken(c.req.header('Authorization') ?? null);

  if (!token) {
    return c.json({ error: 'Unauthorized', code: 'MISSING_TOKEN' }, 401);
  }

  try {
    const payload = await verifyToken(token, c.env.JWT_SECRET);
    if (payload.status !== 'active') {
      return c.json({ error: 'Akun belum aktif', code: 'INACTIVE_ACCOUNT' }, 403);
    }
    c.set('user', payload);
    await next();
  } catch {
    return c.json({ error: 'Token tidak valid atau sudah expired', code: 'INVALID_TOKEN' }, 401);
  }
};
