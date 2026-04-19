// Cloudflare Workers environment bindings
// Sync dengan wrangler.jsonc [vars] dan secrets
export interface CloudflareBindings {
  TURSO_URL: string;
  TURSO_TOKEN: string;
  JWT_SECRET: string;
  ALLOWED_ORIGINS: string; // comma-separated, e.g. "https://lab.smauiiyk.sch.id,http://localhost:4321"
}

// JWT payload — isi token yang dikirim ke client
export interface JWTPayload {
  sub: string;       // user.id
  name: string;
  email: string;
  nisn: string;
  role: 'member' | 'maintainer';
  status: 'pending' | 'active' | 'inactive';
  iat?: number;
  exp?: number;
}
