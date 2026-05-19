import { Hono } from 'hono';
import { createCors } from '@/middleware/cors';
import authRoutes from '@/routes/auth';
import healthRoutes from '@/routes/health';
import membersRoutes from '@/routes/members';
import projectsRoutes from '@/routes/projects';
import activitiesRoutes from '@/routes/activities';
import announcementsRoutes from '@/routes/announcements';
import adminRoutes from '@/routes/admin';
import slimsRoutes from '@/routes/slims';
import profileRoutes from '@/routes/profile';
import notificationsRoutes from '@/routes/notifications';
import publicRoutes from '@/routes/public';
import leaderboardRoutes from '@/routes/leaderboard';
import githubContributionsRoutes from '@/routes/github-contributions';
import learnRoutes from '@/routes/learn';
import uploadRoutes from '@/routes/upload';
import type { CloudflareBindings } from '@/types';

const app = new Hono<{ Bindings: CloudflareBindings }>();

// CORS — harus sebelum semua routes
app.use('*', createCors());

// Routes
app.route('/api/health', healthRoutes);
app.route('/api/auth', authRoutes);
app.route('/api/members', membersRoutes);
app.route('/api/projects', projectsRoutes);
app.route('/api/activities', activitiesRoutes);
app.route('/api/announcements', announcementsRoutes);
app.route('/api/admin', adminRoutes);
app.route('/api/slims', slimsRoutes);
app.route('/api/profile', profileRoutes);
app.route('/api/notifications', notificationsRoutes);
app.route('/api/public', publicRoutes);
app.route('/api/leaderboard', leaderboardRoutes);
app.route('/api/github-contributions', githubContributionsRoutes);
app.route('/api/learn', learnRoutes);
app.route('/api/upload', uploadRoutes);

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
