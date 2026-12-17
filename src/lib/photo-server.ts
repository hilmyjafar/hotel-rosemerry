import "server-only";

type Parsed = { ok: true; buffer: Buffer } | { ok: false; error: string };

// Foto dikirim browser sebagai data URL JPEG (sudah dikecilkan di sisi klien).
// Server tetap memeriksa format, ukuran, dan tanda file JPEG yang asli.
export function parsePhotoData(v: unknown): Parsed {
  if (typeof v !== "string") return { ok: false, error: "Foto tidak valid." };

  const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/.exec(v);
  if (!m) return { ok: false, error: "Format foto tidak valid. Pilih ulang fotonya." };

  const buffer = Buffer.from(m[1], "base64");
  if (buffer.length < 100) return { ok: false, error: "File foto rusak. Pilih ulang fotonya." };
  if (buffer.length > 700_000) {
    return { ok: false, error: "Ukuran foto terlalu besar. Pilih foto yang lebih kecil." };
  }
  if (!(buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff)) {
    return { ok: false, error: "File bukan gambar JPEG yang valid." };
  }
  return { ok: true, buffer };
}
