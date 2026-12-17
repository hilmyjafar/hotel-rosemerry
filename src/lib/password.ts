import "server-only";
import bcrypt from "bcryptjs";

// Satu tempat untuk semua urusan hashing password (bcrypt lewat bcryptjs).
// Password asli tidak pernah disimpan, hanya hash-nya.
export const BCRYPT_ROUNDS = 10;

export function hashPassword(plain: string) {
  return bcrypt.hash(plain, BCRYPT_ROUNDS);
}

export function verifyPassword(plain: string, hash: string) {
  return bcrypt.compare(plain, hash);
}
