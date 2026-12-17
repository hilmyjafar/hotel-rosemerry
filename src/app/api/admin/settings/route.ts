import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import { apiRequireRole } from "@/lib/api-auth";
import { fail, readJson } from "@/lib/api-utils";
import {
  checkName,
  checkOptionalText,
  checkEmailOptional,
  checkPhoneOptional,
  textOrNull,
} from "@/lib/catalog-validation";

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export async function PATCH(req: Request) {
  const auth = await apiRequireRole("admin");
  if (auth.error) return auth.error;

  const body = await readJson(req);
  if (!body) return fail("Permintaan tidak valid.");

  const err =
    checkName(body.hotelName, "Nama hotel", 100) ??
    checkOptionalText(body.address, "Alamat", 500) ??
    checkPhoneOptional(body.phone) ??
    checkEmailOptional(body.email) ??
    checkOptionalText(body.invoiceNote, "Catatan invoice", 1000);
  if (err) return fail(err);

  if (typeof body.checkInTime !== "string" || !TIME_RE.test(body.checkInTime)) {
    return fail("Jam check-in standar tidak valid.");
  }
  if (typeof body.checkOutTime !== "string" || !TIME_RE.test(body.checkOutTime)) {
    return fail("Jam check-out standar tidak valid.");
  }

  try {
    await pool.execute(
      `INSERT INTO hotel_settings
         (id, hotel_name, address, phone, email, invoice_note, checkin_time, checkout_time)
       VALUES (1, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         hotel_name = VALUES(hotel_name), address = VALUES(address),
         phone = VALUES(phone), email = VALUES(email), invoice_note = VALUES(invoice_note),
         checkin_time = VALUES(checkin_time), checkout_time = VALUES(checkout_time)`,
      [
        (body.hotelName as string).trim(),
        textOrNull(body.address),
        textOrNull(body.phone),
        textOrNull(body.email),
        textOrNull(body.invoiceNote),
        `${body.checkInTime}:00`,
        `${body.checkOutTime}:00`,
      ]
    );
  } catch (e) {
    console.error("[SETTINGS PATCH]", e);
    return fail("Terjadi kesalahan di server.", 500);
  }
  return NextResponse.json({ ok: true });
}
