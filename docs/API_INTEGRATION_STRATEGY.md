# Strategi Integrasi API — smauii-dev-api

Dokumen ini adalah panduan arsitektur dan konvensi API untuk ekosistem Digital Lab SMA UII.
Semua sistem yang terhubung (Digital Lab, SLiMS, pangkalan data terpusat) harus mengikuti
konvensi ini.

---

## Konteks

Ekosistem Digital Lab SMA UII terdiri dari beberapa sistem yang perlu saling terhubung:

```
┌─────────────────────────────────────────────────────────────┐
│                    Ekosistem Digital Lab                     │
│                                                             │
│  lab.smauiiyk.sch.id          smauii-dev-api               │
│  (Astro SSR)          ←──────  (Hono + CF Workers)         │
│                                        ↑                    │
│  library.smauiiyk.sch.id               │                    │
│  (SLiMS 9.x)          ←──────  plugin REST API             │
│                                        ↑                    │
│  [MASA DEPAN]                          │                    │
│  Pangkalan Data Terpusat  ←────  Laravel REST API          │
│  (Laravel + Next.js)                                        │
└─────────────────────────────────────────────────────────────┘
```

---

## Fase Integrasi

### Fase 1 — Saat Ini (SLiMS Plugin)

SLiMS menyediakan data anggota via plugin PHP sederhana.

```
Digital Lab → http://smauii-slims-app/plugins/lab-digital-api/api.php
```

**Keterbatasan:**
- Tidak ada NISN (hanya NIS = `member_id` 4 digit)
- Tidak ada data kelas siswa
- Tidak ada sync otomatis

### Fase 2 — Masa Depan (Pangkalan Data Terpusat)

Pangkalan data terpusat (Laravel + Next.js) akan menjadi **single source of truth**.
SLiMS dan Digital Lab keduanya akan mengonsumsi API dari sistem ini.

```
Digital Lab → smauii-dev-api (Hono proxy) → Laravel Central DB API
SLiMS       → Laravel Central DB API
```

---

## Konvensi API yang Harus Diikuti

### 1. Format Response

Semua API dalam ekosistem ini harus menggunakan format response yang konsisten:

```json
// Success
{
  "data": { ... }
}

// Error
{
  "error": "Pesan error yang human-readable",
  "code": "SNAKE_CASE_ERROR_CODE",  // opsional, untuk programmatic handling
  "details": { ... }                // opsional, detail tambahan
}
```

### 2. Endpoint Verifikasi Anggota

Kontrak ini harus dipertahankan di semua fase — baik SLiMS plugin maupun Laravel nanti:

```
GET /api/member/verify?nis={nis}
Header: X-Lab-API-Key: {key}

Response 200:
{
  "found": true,
  "nis": "1763",
  "nisn": "0012345678",    // kosong di SLiMS, tersedia di sistem terpusat
  "name": "AHMAD ZIDAN",
  "email": "1763@students.smauiiyk.sch.id",
  "class": "XII IPA 1",   // kosong di SLiMS, tersedia di sistem terpusat
  "gender": "L",
  "birth_date": "2006-02-25",
  "phone": "",
  "member_type": "Siswa",
  "expire_date": "2026-08-12",
  "is_expired": false,
  "is_pending": false
}

Response 404:
{ "found": false }

Response 401:
{ "error": "Unauthorized" }
```

### 3. Autentikasi

- Semua API internal menggunakan `X-Lab-API-Key` header
- Key disimpan di environment variable, tidak pernah di-commit
- Gunakan `hash_equals()` (PHP) atau `timingSafeEqual()` (Node) untuk mencegah timing attack

### 4. Field Naming

- **snake_case** untuk semua field di API response (konsisten dengan PHP/Laravel convention)
- Sisi TypeScript melakukan mapping ke camelCase saat konsumsi

```typescript
// Di verify.ts — mapping snake_case → camelCase
return {
  nis:       data.nis,
  name:      data.name,
  isExpired: data.is_expired,   // snake → camel
  expiredAt: data.expire_date,  // snake → camel
};
```

---

## Strategi Type Safety (JS/TS ↔ PHP)

### Pilihan yang Disepakati: REST + OpenAPI → TypeScript Types

**Bukan gRPC** — terlalu kompleks untuk skala ini, butuh ekstensi PHP tambahan,
dan tidak memberikan keuntungan signifikan.

**Alur yang direkomendasikan:**

```
Laravel API
    │
    ▼ generate (L5-Swagger / Scribe)
OpenAPI Spec (openapi.json)
    │
    ▼ openapi-typescript
TypeScript Types (auto-generated)
    │
    ▼ import
smauii-dev-api + Digital Lab
```

**Implementasi:**

```bash
# Install di smauii-dev-api
bun add -d openapi-typescript

# Generate types dari Laravel API
bunx openapi-typescript https://api.smauiiyk.sch.id/openapi.json -o src/types/api.d.ts
```

```typescript
// Penggunaan di smauii-dev-api
import type { paths } from './types/api';

type MemberVerifyResponse = paths['/api/member/verify']['get']['responses']['200']['content']['application/json'];
```

### Alternatif: Hono RPC (jika semua lewat smauii-dev-api)

Jika Digital Lab mengonsumsi semua data via `smauii-dev-api` (bukan langsung ke Laravel):

```typescript
// smauii-dev-api/src/index.ts
const app = new Hono()
  .get('/member/verify', async (c) => {
    // proxy ke Laravel atau SLiMS
    return c.json(data);
  });

export type AppType = typeof app;

// Digital Lab — fully typed, no manual interface
import { hc } from 'hono/client';
import type { AppType } from 'smauii-dev-api';

const api = hc<AppType>(API_BASE_URL);
const member = await api.member.verify.$get({ query: { nis: '1763' } });
```

---

## Catatan Penting untuk Pengembang smauii-dev-api

### Saat Ini
- Digital Lab langsung call SLiMS plugin (`http://smauii-slims-app/plugins/lab-digital-api/api.php`)
- `smauii-dev-api` belum dipakai untuk integrasi ini
- Konvensi response format di atas sudah diimplementasikan di plugin SLiMS

### Saat Pangkalan Data Terpusat Siap
1. Implementasikan endpoint `/member/verify` di `smauii-dev-api` sebagai proxy ke Laravel
2. Digital Lab cukup ganti `SLIMS_API_URL` → URL `smauii-dev-api`
3. Tidak perlu ubah kode platform Digital Lab — hanya env var

### Kontrak yang Tidak Boleh Berubah
Field-field berikut harus selalu ada di response verifikasi anggota:
- `found` (boolean)
- `nis` (string)
- `name` (string)
- `email` (string)
- `is_expired` (boolean)
- `is_pending` (boolean)

Field opsional (boleh kosong/null di SLiMS, harus tersedia di sistem terpusat):
- `nisn`, `class`, `gender`, `birth_date`, `phone`, `member_type`, `expire_date`
