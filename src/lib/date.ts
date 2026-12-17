// Tanggal "hari ini" menurut zona waktu hotel (WIB), format YYYY-MM-DD
export function todayJakarta(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
}

export function isValidDate(s: string | undefined | null): s is string {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

const dateFmt = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const longFmt = new Intl.DateTimeFormat("id-ID", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

// "2026-12-14" -> "14 Des 2026"
export function formatDateId(s: string): string {
  return dateFmt.format(new Date(`${s}T00:00:00Z`));
}

// "2026-12-14" -> "Senin, 14 Desember 2026"
export function formatDateLong(s: string): string {
  return longFmt.format(new Date(`${s}T00:00:00Z`));
}

export function addDays(s: string, n: number): string {
  const d = new Date(`${s}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function diffNights(checkIn: string, checkOut: string): number {
  return Math.round(
    (Date.parse(`${checkOut}T00:00:00Z`) - Date.parse(`${checkIn}T00:00:00Z`)) / 86400000
  );
}

// Waktu sekarang menurut WIB, format DATETIME MySQL: "YYYY-MM-DD HH:mm:ss".
// Semua jam aktual (check-in, check-out, pembayaran) disimpan dalam WIB
// supaya sama di komputer lokal maupun di server deploy.
export function nowJakartaSql(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const g = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  return `${g("year")}-${g("month")}-${g("day")} ${g("hour")}:${g("minute")}:${g("second")}`;
}

// "2026-12-14 14:05" -> "14.05"
export function formatTime(dt: string): string {
  return (dt.split(" ")[1] ?? "").slice(0, 5).replace(":", ".");
}

// "2026-12-14 14:05" -> "14 Des 2026, 14.05"
export function formatDateTimeId(dt: string): string {
  return `${formatDateId(dt.split(" ")[0])}, ${formatTime(dt)}`;
}

// "2026-12-14" -> "20261214"
export function dateCode(s: string): string {
  return s.replace(/-/g, "");
}
