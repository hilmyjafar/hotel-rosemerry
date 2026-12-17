import { ROLES } from "./roles";

const USERNAME_RE = /^[A-Za-z0-9_.-]{3,30}$/;

export function checkUsername(v: unknown): string | null {
  if (typeof v !== "string" || !USERNAME_RE.test(v)) {
    return "Nama pengguna 3-30 karakter: huruf, angka, titik, garis bawah, atau strip.";
  }
  return null;
}

export function checkFullName(v: unknown): string | null {
  if (typeof v !== "string" || !v.trim() || v.trim().length > 100) {
    return "Nama lengkap wajib diisi (maksimal 100 karakter).";
  }
  return null;
}

export function checkPassword(v: unknown): string | null {
  if (typeof v !== "string" || v.length < 8 || v.length > 72) {
    return "Kata sandi harus 8-72 karakter.";
  }
  return null;
}

export function checkRole(v: unknown): string | null {
  if (typeof v !== "string" || !(ROLES as string[]).includes(v)) {
    return "Role tidak valid.";
  }
  return null;
}
