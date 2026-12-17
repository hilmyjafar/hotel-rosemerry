import { NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2";
import { pool } from "@/lib/db";
import { apiRequireRole } from "@/lib/api-auth";
import { fail } from "@/lib/api-utils";
import { likeTerm } from "@/lib/paging";

// Pencarian cepat tamu untuk form reservasi
export async function GET(req: Request) {
  const auth = await apiRequireRole("resepsionis");
  if (auth.error) return auth.error;

  const q = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 50);
  if (q.length < 2) return NextResponse.json({ guests: [] });

  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT id, full_name, phone FROM guests
       WHERE full_name LIKE ? OR phone LIKE ? ORDER BY full_name LIMIT 8`,
      [likeTerm(q), likeTerm(q)]
    );
    return NextResponse.json({
      guests: rows.map((r) => ({ id: r.id, fullName: r.full_name, phone: r.phone })),
    });
  } catch (e) {
    console.error("[GUESTS SEARCH]", e);
    return fail("Terjadi kesalahan di server.", 500);
  }
}
