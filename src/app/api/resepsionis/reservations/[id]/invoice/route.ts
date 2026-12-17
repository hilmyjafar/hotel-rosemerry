import { NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2";
import { pool } from "@/lib/db";
import { apiRequireRole } from "@/lib/api-auth";
import { fail, parseId } from "@/lib/api-utils";
import { ensureInvoice } from "@/lib/payments";

type Ctx = { params: Promise<{ id: string }> };

// Invoice terbit otomatis saat check-out. Endpoint ini hanya untuk reservasi lama
// yang sudah check-out tetapi belum punya invoice.
export async function POST(_req: Request, { params }: Ctx) {
  const auth = await apiRequireRole("resepsionis");
  if (auth.error) return auth.error;

  const id = parseId((await params).id);
  if (!id) return fail("ID tidak valid.");

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [rows] = await conn.execute<RowDataPacket[]>(
      "SELECT id, status, total_price FROM reservations WHERE id = ? FOR UPDATE",
      [id]
    );
    const rs = rows[0];
    if (!rs) {
      await conn.rollback();
      return fail("Reservasi tidak ditemukan.", 404);
    }
    if (rs.status !== "checked_out") {
      await conn.rollback();
      return fail("Invoice terbit otomatis saat tamu check-out.", 409);
    }
    const invoiceId = await ensureInvoice(conn, id, Number(rs.total_price), auth.user.id);
    await conn.commit();
    return NextResponse.json({ ok: true, id: invoiceId });
  } catch (e) {
    await conn.rollback();
    console.error("[INVOICE POST]", e);
    return fail("Terjadi kesalahan di server.", 500);
  } finally {
    conn.release();
  }
}
