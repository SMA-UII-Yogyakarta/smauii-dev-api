# smauii-dev-api

REST API for SMAUII Developer Foundation, running on Cloudflare Workers.

## Development

```bash
# Install dependencies
bun install

# Run locally
bun run dev
```

## Deployment

```bash
# Set secrets (one-time setup)
bunx wrangler secret put TURSO_URL
bunx wrangler secret put TURSO_TOKEN
bunx wrangler secret put JWT_SECRET
bunx wrangler secret put SLIMS_API_URL
bunx wrangler secret put SLIMS_API_KEY

# Deploy
bun run deploy
```

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `TURSO_URL` | Yes | Turso database URL |
| `TURSO_TOKEN` | Yes | Turso auth token |
| `JWT_SECRET` | Yes | Secret for JWT signing |
| `SLIMS_API_URL` | No | SLiMS API URL (falls back to mock) |
| `SLIMS_API_KEY` | No | SLiMS API key |
| `ALLOWED_ORIGINS` | Yes | Comma-separated CORS origins |

## API Endpoints

| Route | Method | Auth | Description |
|-------|--------|------|-------------|
| `/api/health` | GET | - | Health check |
| `/api/auth/register` | POST | - | Register new user |
| `/api/auth/login` | POST | - | Login, returns JWT |
| `/api/auth/logout` | POST | - | Logout (client-side token clear) |
| `/api/auth/me` | GET | JWT | Get current user |
| `/api/profile` | GET | JWT | Get user profile |
| `/api/profile` | PATCH | JWT | Update profile |
| `/api/members` | GET | JWT (maintainer) | List all members |
| `/api/projects` | GET | - | List projects |
| `/api/projects` | POST | JWT (active) | Create project |
| `/api/projects/:id` | PATCH | JWT (owner/maintainer) | Update project |
| `/api/projects/:id` | DELETE | JWT (owner/maintainer) | Delete project |
| `/api/activities` | GET | - | List activities |
| `/api/activities` | POST | JWT (active) | Create activity |
| `/api/activities/:id` | DELETE | JWT (owner/maintainer) | Delete activity |
| `/api/announcements` | GET | - | List announcements |
| `/api/announcements` | POST | JWT (maintainer) | Create announcement |
| `/api/announcements/:id` | PATCH | JWT (maintainer) | Update announcement |
| `/api/announcements/:id` | DELETE | JWT (maintainer) | Delete announcement |
| `/api/notifications` | GET | JWT | Get notifications |
| `/api/notifications/read` | POST | JWT | Mark all as read |
| `/api/public/members` | GET | - | Public members list |
| `/api/public/projects` | GET | - | Public projects list |
| `/api/leaderboard` | GET | - | Badge leaderboard |
| `/api/github-contributions` | GET | JWT | GitHub contributions |
| `/api/learn/progress` | POST | JWT (active) | Mark lesson complete |
| `/api/learn/reading` | POST | JWT (active) | Reading session |
| `/api/upload/image` | POST | JWT (active) | Upload image |
| `/api/admin/stats` | GET | JWT (maintainer) | Dashboard stats |
| `/api/admin/approve` | POST | JWT (maintainer) | Approve/reject user |
| `/api/admin/users` | GET | JWT (maintainer) | Get user details |
| `/api/admin/users` | PATCH | JWT (maintainer) | Update user |
| `/api/admin/users` | DELETE | JWT (maintainer) | Delete user |
| `/api/slims/verify` | POST | - | Verify NIS |
| `/api/slims/search` | GET | - | Search members |
| `/api/slims/top-visitors` | GET | - | Top visitors |

## Type Generation

```bash
bun run cf-typegen
```

This generates `worker-configuration.d.ts` with proper TypeScript types for Cloudflare bindings.
