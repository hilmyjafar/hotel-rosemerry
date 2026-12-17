import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import { apiRequireRole } from "@/lib/api-auth";
import { fail, readJson, dbErrorCode } from "@/lib/api-utils";
import { checkRoomNumber, checkRoomStatus } from "@/lib/catalog-validation";

export async function POST(req: Request) {
  const auth = await apiRequireRole("admin");
  if (auth.error) return auth.error;

  const body = await readJson(req);
  if (!body) return fail("Permintaan tidak valid.");

  const err = checkRoomNumber(body.roomNumber) ?? checkRoomStatus(body.status);
  if (err) return fail(err);
  const typeId = body.roomTypeId;
  if (typeof typeId !== "number" || !Number.isInteger(typeId) || typeId <= 0) {
    return fail("Tipe kamar wajib dipilih.");
  }

  try {
    await pool.execute(
      "INSERT INTO rooms (room_number, room_type_id, operational_status) VALUES (?, ?, ?)",
      [(body.roomNumber as string).trim(), typeId, body.status as string]
    );
  } catch (e) {
    const code = dbErrorCode(e);
    if (code === "ER_DUP_ENTRY") return fail("Nomor kamar sudah ada.", 409);
    if (code === "ER_NO_REFERENCED_ROW_2") return fail("Tipe kamar tidak valid.");
    console.error("[ROOMS POST]", e);
    return fail("Terjadi kesalahan di server.", 500);
  }
  return NextResponse.json({ ok: true }, { status: 201 });
}
