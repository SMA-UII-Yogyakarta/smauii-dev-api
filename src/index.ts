import { Hono } from 'hono';
import { createCors } from './middleware/cors';
import authRoutes from './routes/auth';
import healthRoutes from './routes/health';
import type { CloudflareBindings } from './types';

const app = new Hono<{ Bindings: CloudflareBindings }>();

// CORS — harus sebelum semua routes
app.use('*', createCors());

// Routes
app.route('/api/health', healthRoutes);
app.route('/api/auth', authRoutes);

// 404 fallback
app.notFound((c) => {
  return c.json({ error: 'Endpoint tidak ditemukan', code: 'NOT_FOUND' }, 404);
});

// Error handler
app.onError((err, c) => {
  console.error('Unhandled error:', err);
  return c.json({ error: 'Internal server error', code: 'INTERNAL_ERROR' }, 500);
});

export default app;
