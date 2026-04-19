/**
 * Password hashing — bcryptjs (pure JS, kompatibel CF Workers)
 *
 * Catatan: idealnya pakai Argon2id tapi @node-rs/argon2 butuh native addon
 * yang tidak didukung CF Workers. bcryptjs adalah alternatif pure JS yang aman.
 * Jika di masa depan CF Workers support WASM Argon2, ganti di sini saja.
 */
import bcrypt from 'bcryptjs';

const ROUNDS = 12;

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, ROUNDS);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}
