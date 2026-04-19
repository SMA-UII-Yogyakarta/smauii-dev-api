import { SignJWT, jwtVerify } from 'jose';
import type { JWTPayload } from '../types';

const ALG = 'HS256';
const EXPIRY = '7d';

function getSecret(secret: string): Uint8Array {
  return new TextEncoder().encode(secret);
}

/**
 * Generate JWT token untuk user yang berhasil login.
 */
export async function generateToken(
  payload: Omit<JWTPayload, 'iat' | 'exp'>,
  secret: string
): Promise<string> {
  return new SignJWT(payload as Record<string, unknown>)
    .setProtectedHeader({ alg: ALG })
    .setIssuedAt()
    .setExpirationTime(EXPIRY)
    .sign(getSecret(secret));
}

/**
 * Verify dan decode JWT token.
 * Throws jika token invalid atau expired.
 */
export async function verifyToken(
  token: string,
  secret: string
): Promise<JWTPayload> {
  const { payload } = await jwtVerify(token, getSecret(secret));
  return payload as unknown as JWTPayload;
}

/**
 * Extract token dari Authorization header.
 * Format: "Bearer <token>"
 */
export function extractBearerToken(authHeader: string | null): string | null {
  if (!authHeader?.startsWith('Bearer ')) return null;
  return authHeader.slice(7);
}
