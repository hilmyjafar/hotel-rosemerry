import type { RowDataPacket } from "mysql2";
import { pool } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { parseId } from "@/lib/api-utils";

type Ctx = { params: Promise<{ id: string }> };

// Menyajikan foto tipe kamar dari database. Hanya untuk pengguna yang sudah login.
export async function GET(_req: Request, { params }: Ctx) {
  const user = await getCurrentUser();
  if (!user) return new Response("Belum login.", { status: 401 });

  const id = parseId((await params).id);
  if (!id) return new Response("Tidak ditemukan.", { status: 404 });

  const [rows] = await pool.execute<RowDataPacket[]>(
    "SELECT photo_data, photo_mime FROM room_types WHERE id = ? LIMIT 1",
    [id]
  );
  const row = rows[0];
  if (!row?.photo_data) return new Response("Tidak ditemukan.", { status: 404 });

  return new Response(new Uint8Array(row.photo_data as Buffer), {
    headers: {
      "Content-Type": (row.photo_mime as string | null) ?? "image/jpeg",
      // Alamat memuat parameter versi, jadi aman disimpan lama di browser
      "Cache-Control": "private, max-age=31536000, immutable",
    },
  });
}
