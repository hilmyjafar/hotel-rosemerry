import { NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2";
import { pool } from "@/lib/db";
import { apiRequireRole } from "@/lib/api-auth";
import { fail, readJson, parseId } from "@/lib/api-utils";
import { formatRupiah } from "@/lib/format";
import {
  parsePaymentInput,
  choosePaymentType,
  getNetPaid,
  insertPayment,
} from "@/lib/payments";

type Ctx = { params: Promise<{ id: string }> };

// Catat pembayaran. Boleh dicicil, tidak boleh melebihi sisa tagihan.
// Jenis (uang muka / cicilan / pelunasan) ditentukan otomatis oleh sistem.
export async function POST(req: Request, { params }: Ctx) {
  const auth = await apiRequireRole("resepsionis");
  if (auth.error) return auth.error;

  const id = parseId((await params).id);
  if (!id) return fail("ID tidak valid.");

  const body = await readJson(req);
  if (!body) return fail("Permintaan tidak valid.");
  const parsed = parsePaymentInput(body);
  if (!parsed.ok) return fail(parsed.error);
  const input = parsed.value;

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
    if (rs.status === "cancelled") {
      await conn.rollback();
      return fail("Reservasi sudah dibatalkan.", 409);
    }

    const remaining = Number(rs.total_price) - (await getNetPaid(conn, id));
    if (remaining <= 0) {
      await conn.rollback();
      return fail("Tagihan sudah lunas.", 409);
    }
    if (input.amount > remaining) {
      await conn.rollback();
      return fail(`Jumlah melebihi sisa tagihan (${formatRupiah(remaining)}).`);
    }

    const paymentId = await insertPayment(conn, {
      reservationId: id,
      type: choosePaymentType(rs.status, input.amount, remaining),
      input,
      userId: auth.user.id,
    });

    await conn.commit();
    return NextResponse.json({ ok: true, id: paymentId, paymentId }, { status: 201 });
  } catch (e) {
    await conn.rollback();
    console.error("[PAYMENTS POST]", e);
    return fail("Terjadi kesalahan di server.", 500);
  } finally {
    conn.release();
  }
}
