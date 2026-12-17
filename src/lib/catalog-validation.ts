export const ROOM_STATUSES = ["available", "maintenance"] as const;
export type RoomStatus = (typeof ROOM_STATUSES)[number];

export function checkName(v: unknown, label: string, max: number): string | null {
  if (typeof v !== "string" || !v.trim() || v.trim().length > max) {
    return `${label} wajib diisi (maksimal ${max} karakter).`;
  }
  return null;
}

export function checkOptionalText(v: unknown, label: string, max: number): string | null {
  if (v === undefined || v === null || v === "") return null;
  if (typeof v !== "string" || v.trim().length > max) {
    return `${label} maksimal ${max} karakter.`;
  }
  return null;
}

export function checkPrice(v: unknown): string | null {
  if (typeof v !== "number" || !Number.isFinite(v) || v < 0 || v > 1_000_000_000) {
    return "Harga per malam harus berupa angka 0 sampai 1.000.000.000.";
  }
  return null;
}

export function checkRoomNumber(v: unknown): string | null {
  if (typeof v !== "string" || !/^[A-Za-z0-9-]{1,10}$/.test(v.trim())) {
    return "Nomor kamar 1-10 karakter: huruf, angka, atau strip.";
  }
  return null;
}

export function checkRoomStatus(v: unknown): string | null {
  if (typeof v !== "string" || !(ROOM_STATUSES as readonly string[]).includes(v)) {
    return "Status kamar tidak valid.";
  }
  return null;
}

export function checkEmailOptional(v: unknown): string | null {
  if (v === undefined || v === null || v === "") return null;
  if (typeof v !== "string" || v.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim())) {
    return "Format email tidak valid.";
  }
  return null;
}

export function checkPhoneOptional(v: unknown): string | null {
  if (v === undefined || v === null || v === "") return null;
  if (typeof v !== "string" || v.length > 30 || !/^[0-9+()\-\s]+$/.test(v)) {
    return "Nomor telepon hanya boleh berisi angka, spasi, +, -, dan tanda kurung.";
  }
  return null;
}

// Daftar id fasilitas: undefined -> [], selain itu harus array angka bulat positif
export function parseIdList(v: unknown): number[] | null {
  if (v === undefined || v === null) return [];
  if (!Array.isArray(v) || v.length > 100) return null;
  const out = new Set<number>();
  for (const x of v) {
    if (typeof x !== "number" || !Number.isInteger(x) || x <= 0) return null;
    out.add(x);
  }
  return [...out];
}

export function textOrNull(v: unknown): string | null {
  return typeof v === "string" && v.trim() ? v.trim() : null;
}

export function checkCapacity(v: unknown): string | null {
  if (typeof v !== "number" || !Number.isInteger(v) || v < 1 || v > 20) {
    return "Kapasitas harus angka bulat 1-20 tamu.";
  }
  return null;
}

export function numberOrNull(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}
