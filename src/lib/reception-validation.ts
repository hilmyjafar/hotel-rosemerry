import { isValidDate } from "./date";
import { METHOD_LABEL } from "./labels";

export function checkPhoneRequired(v: unknown): string | null {
  if (typeof v !== "string" || !/^[0-9+()\-\s]{6,30}$/.test(v.trim())) {
    return "Nomor telepon wajib diisi (6-30 karakter: angka, spasi, +, -, atau kurung).";
  }
  return null;
}

export function checkDateField(v: unknown, label: string): string | null {
  if (typeof v !== "string" || !isValidDate(v)) return `${label} tidak valid.`;
  return null;
}

export function checkPositiveInt(v: unknown, label: string): string | null {
  if (typeof v !== "number" || !Number.isInteger(v) || v <= 0) return `${label} tidak valid.`;
  return null;
}

export function checkAmount(v: unknown): string | null {
  if (typeof v !== "number" || !Number.isInteger(v) || v < 1 || v > 1_000_000_000) {
    return "Jumlah pembayaran harus angka bulat minimal Rp1.";
  }
  return null;
}

export function checkMethod(v: unknown): string | null {
  if (typeof v !== "string" || !(v in METHOD_LABEL)) return "Metode pembayaran tidak valid.";
  return null;
}
