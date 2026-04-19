import { Hono } from 'hono';
import type { CloudflareBindings } from '../types';
import pkg from '../../package.json';

const health = new Hono<{ Bindings: CloudflareBindings }>();

health.get('/', (c) => {
  return c.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: pkg.version,
    service: pkg.name,
  });
});

export default health;
