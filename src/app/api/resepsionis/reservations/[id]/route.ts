import { NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2";
import { pool } from "@/lib/db";
import { apiRequireRole } from "@/lib/api-auth";
import { fail, readJson, parseId } from "@/lib/api-utils";
import { todayJakarta, nowJakartaSql, formatDateId } from "@/lib/date";
import { formatRupiah } from "@/lib/format";
import { parsePaymentInput, insertPayment, getNetPaid, ensureInvoice } from "@/lib/payments";

type Ctx = { params: Promise<{ id: string }> };

// Aksi pada reservasi: check-in, check-out (wajib lunas), atau batal (uang muka dikembalikan / hangus)
export async function PATCH(req: Request, { params }: Ctx) {
  const auth = await apiRequireRole("resepsionis");
  if (auth.error) return auth.error;

  const id = parseId((await params).id);
  if (!id) return fail("ID tidak valid.");

  const body = await readJson(req);
  const action = body?.action;
  if (!body || (action !== "check-in" && action !== "check-out" && action !== "cancel")) {
    return fail("Aksi tidak valid.");
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [rows] = await conn.execute<RowDataPacket[]>(
      `SELECT id, room_id, status, total_price, DATE_FORMAT(check_in, '%Y-%m-%d') AS ci
       FROM reservations WHERE id = ? FOR UPDATE`,
      [id]
    );
    const rs = rows[0];
    if (!rs) {
      await conn.rollback();
      return fail("Reservasi tidak ditemukan.", 404);
    }
    const total = Number(rs.total_price);

    // ---------- CHECK-IN ----------
    if (action === "check-in") {
      if (rs.status !== "booked") {
        await conn.rollback();
        return fail("Hanya reservasi berstatus Dipesan yang bisa di-check-in.", 409);
      }
      if (rs.ci > todayJakarta()) {
        await conn.rollback();
        return fail(`Belum waktunya check-in. Tanggal check-in ${formatDateId(rs.ci)}.`, 409);
      }
      const [room] = await conn.execute<RowDataPacket[]>(
        "SELECT operational_status FROM rooms WHERE id = ? LIMIT 1",
        [rs.room_id]
      );
      if (room[0]?.operational_status !== "available") {
        await conn.rollback();
        return fail("Kamar sedang dalam perawatan.", 409);
      }
      const [other] = await conn.execute<RowDataPacket[]>(
        "SELECT id FROM reservations WHERE room_id = ? AND status = 'checked_in' AND id <> ? LIMIT 1",
        [rs.room_id, id]
      );
      if (other[0]) {
        await conn.rollback();
        return fail("Kamar masih ditempati tamu lain.", 409);
      }
      await conn.execute(
        "UPDATE reservations SET status = 'checked_in', checked_in_at = ? WHERE id = ?",
        [nowJakartaSql(), id]
      );
      await conn.commit();
      return NextResponse.json({ ok: true });
    }

    // ---------- CHECK-OUT ----------
    if (action === "check-out") {
      if (rs.status !== "checked_in") {
        await conn.rollback();
        return fail("Hanya tamu yang sedang menginap yang bisa di-check-out.", 409);
      }

      const paid = await getNetPaid(conn, id);
      const remaining = total - paid;
      let paymentId: number | null = null;

      if (remaining > 0) {
        if (body.payment === undefined || body.payment === null) {
          await conn.rollback();
          return fail(`Tagihan belum lunas. Sisa ${formatRupiah(remaining)}.`, 409);
        }
        const parsed = parsePaymentInput(body.payment);
        if (!parsed.ok) {
          await conn.rollback();
          return fail(parsed.error);
        }
        if (parsed.value.amount !== remaining) {
          await conn.rollback();
          return fail(`Pembayaran harus sebesar sisa tagihan (${formatRupiah(remaining)}).`);
        }
        paymentId = await insertPayment(conn, {
          reservationId: id,
          type: "settlement",
          input: parsed.value,
          userId: auth.user.id,
        });
      }

      await conn.execute(
        "UPDATE reservations SET status = 'checked_out', checked_out_at = ? WHERE id = ?",
        [nowJakartaSql(), id]
      );
      const invoiceId = await ensureInvoice(conn, id, total, auth.user.id);

      await conn.commit();
      return NextResponse.json({ ok: true, paymentId, invoiceId });
    }

    // ---------- BATAL ----------
    if (rs.status !== "booked") {
      await conn.rollback();
      return fail("Hanya reservasi berstatus Dipesan yang bisa dibatalkan.", 409);
    }

    const paid = await getNetPaid(conn, id);
    let paymentId: number | null = null;

    if (paid > 0) {
      if (typeof body.refund !== "boolean") {
        await conn.rollback();
        return fail("Tentukan apakah uang muka dikembalikan atau hangus.");
      }
      if (body.refund) {
        const parsed = parsePaymentInput(body.payment, { refund: true, amount: paid });
        if (!parsed.ok) {
          await conn.rollback();
          return fail(parsed.error);
        }
        paymentId = await insertPayment(conn, {
          reservationId: id,
          type: "refund",
          input: parsed.value,
          userId: auth.user.id,
        });
      }
    }

    await conn.execute("UPDATE reservations SET status = 'cancelled' WHERE id = ?", [id]);
    await conn.commit();
    return NextResponse.json({ ok: true, paymentId });
  } catch (e) {
    await conn.rollback();
    console.error("[RESERVATION ACTION]", e);
    return fail("Terjadi kesalahan di server.", 500);
  } finally {
    conn.release();
  }
}
