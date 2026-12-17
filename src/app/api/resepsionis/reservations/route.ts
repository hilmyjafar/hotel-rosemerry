import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { pool } from "@/lib/db";
import { apiRequireRole } from "@/lib/api-auth";
import { fail, readJson } from "@/lib/api-utils";
import { checkOptionalText, textOrNull } from "@/lib/catalog-validation";
import { checkDateField, checkPositiveInt } from "@/lib/reception-validation";
import { todayJakarta, diffNights, dateCode } from "@/lib/date";
import { parsePaymentInput, insertPayment, type PaymentInput } from "@/lib/payments";
import { formatRupiah } from "@/lib/format";

// Buat reservasi baru: cek bentrok tanggal + uang muka opsional dalam satu transaksi
export async function POST(req: Request) {
  const auth = await apiRequireRole("resepsionis");
  if (auth.error) return auth.error;

  const body = await readJson(req);
  if (!body) return fail("Permintaan tidak valid.");

  const err =
    checkPositiveInt(body.guestId, "Tamu") ??
    checkPositiveInt(body.roomId, "Kamar") ??
    checkDateField(body.checkIn, "Tanggal check-in") ??
    checkDateField(body.checkOut, "Tanggal check-out") ??
    checkOptionalText(body.notes, "Catatan", 500);
  if (err) return fail(err);

  const guestId = body.guestId as number;
  const roomId = body.roomId as number;
  const checkIn = body.checkIn as string;
  const checkOut = body.checkOut as string;

  const today = todayJakarta();
  if (checkIn < today) return fail("Tanggal check-in tidak boleh sebelum hari ini.");
  const nights = diffNights(checkIn, checkOut);
  if (nights < 1) return fail("Tanggal check-out harus setelah tanggal check-in.");
  if (nights > 60) return fail("Maksimal 60 malam per reservasi.");

  let deposit: PaymentInput | null = null;
  if (body.deposit !== undefined && body.deposit !== null) {
    const parsed = parsePaymentInput(body.deposit);
    if (!parsed.ok) return fail(parsed.error);
    deposit = parsed.value;
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // Kunci baris kamar supaya dua resepsionis tidak bisa memesan kamar yang sama bersamaan
    const [roomRows] = await conn.execute<RowDataPacket[]>(
      "SELECT id, operational_status, room_type_id FROM rooms WHERE id = ? FOR UPDATE",
      [roomId]
    );
    const room = roomRows[0];
    if (!room) {
      await conn.rollback();
      return fail("Kamar tidak ditemukan.", 404);
    }
    if (room.operational_status !== "available") {
      await conn.rollback();
      return fail("Kamar sedang dalam perawatan.", 409);
    }

    const [guestRows] = await conn.execute<RowDataPacket[]>(
      "SELECT id FROM guests WHERE id = ? LIMIT 1",
      [guestId]
    );
    if (!guestRows[0]) {
      await conn.rollback();
      return fail("Tamu tidak ditemukan.", 404);
    }

    // Bentrok kalau rentang tanggalnya beririsan. Check-out dan check-in di hari yang sama boleh.
    const [overlap] = await conn.execute<RowDataPacket[]>(
      `SELECT id FROM reservations
       WHERE room_id = ? AND status IN ('booked', 'checked_in')
         AND check_in < ? AND check_out > ? LIMIT 1`,
      [roomId, checkOut, checkIn]
    );
    if (overlap[0]) {
      await conn.rollback();
      return fail("Kamar sudah dipesan pada tanggal tersebut. Pilih kamar atau tanggal lain.", 409);
    }

    const [priceRows] = await conn.execute<RowDataPacket[]>(
      "SELECT price_per_night FROM room_types WHERE id = ? LIMIT 1",
      [room.room_type_id]
    );
    const price = Number(priceRows[0].price_per_night);
    const total = price * nights;

    if (deposit && deposit.amount > total) {
      await conn.rollback();
      return fail(`Uang muka melebihi total tagihan (${formatRupiah(total)}).`);
    }

    const [ins] = await conn.execute<ResultSetHeader>(
      `INSERT INTO reservations
         (reservation_code, guest_id, room_id, created_by, check_in, check_out,
          nights, price_per_night, total_price, status, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'booked', ?)`,
      [
        `TMP-${randomUUID().slice(0, 12)}`,
        guestId,
        roomId,
        auth.user.id,
        checkIn,
        checkOut,
        nights,
        price,
        total,
        textOrNull(body.notes),
      ]
    );
    const code = `RSV-${dateCode(today)}-${String(ins.insertId).padStart(4, "0")}`;
    await conn.execute("UPDATE reservations SET reservation_code = ? WHERE id = ?", [
      code,
      ins.insertId,
    ]);

    let paymentId: number | null = null;
    if (deposit) {
      paymentId = await insertPayment(conn, {
        reservationId: ins.insertId,
        type: deposit.amount === total ? "settlement" : "deposit",
        input: deposit,
        userId: auth.user.id,
      });
    }

    await conn.commit();
    return NextResponse.json({ ok: true, id: ins.insertId, code, paymentId }, { status: 201 });
  } catch (e) {
    await conn.rollback();
    console.error("[RESERVATIONS POST]", e);
    return fail("Terjadi kesalahan di server.", 500);
  } finally {
    conn.release();
  }
}
