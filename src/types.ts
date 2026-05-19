// Cloudflare Workers environment bindings
// Sync dengan wrangler.jsonc [vars] dan secrets
export interface CloudflareBindings {
  TURSO_URL: string;
  TURSO_TOKEN: string;
  JWT_SECRET: string;
  ALLOWED_ORIGINS: string;
  SLIMS_API_URL?: string;
  SLIMS_API_KEY?: string;
}

// JWT payload — isi token yang dikirim ke client
export interface JWTPayload {
  sub: string;       // user.id
  name: string;
  email: string;
  nis: string;
  nisn: string | null;
  role: 'member' | 'maintainer';
  status: 'pending' | 'active' | 'inactive';
  iat?: number;
  exp?: number;
}
