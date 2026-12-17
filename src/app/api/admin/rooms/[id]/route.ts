import { NextResponse } from "next/server";
import type { ResultSetHeader } from "mysql2";
import { pool } from "@/lib/db";
import { apiRequireRole } from "@/lib/api-auth";
import { fail, readJson, parseId, dbErrorCode } from "@/lib/api-utils";
import { checkRoomNumber, checkRoomStatus } from "@/lib/catalog-validation";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  const auth = await apiRequireRole("admin");
  if (auth.error) return auth.error;

  const id = parseId((await params).id);
  if (!id) return fail("ID tidak valid.");

  const body = await readJson(req);
  if (!body) return fail("Permintaan tidak valid.");

  const err = checkRoomNumber(body.roomNumber) ?? checkRoomStatus(body.status);
  if (err) return fail(err);
  const typeId = body.roomTypeId;
  if (typeof typeId !== "number" || !Number.isInteger(typeId) || typeId <= 0) {
    return fail("Tipe kamar wajib dipilih.");
  }

  try {
    const [res] = await pool.execute<ResultSetHeader>(
      "UPDATE rooms SET room_number = ?, room_type_id = ?, operational_status = ? WHERE id = ?",
      [(body.roomNumber as string).trim(), typeId, body.status as string, id]
    );
    if (res.affectedRows === 0) return fail("Kamar tidak ditemukan.", 404);
  } catch (e) {
    const code = dbErrorCode(e);
    if (code === "ER_DUP_ENTRY") return fail("Nomor kamar sudah ada.", 409);
    if (code === "ER_NO_REFERENCED_ROW_2") return fail("Tipe kamar tidak valid.");
    console.error("[ROOMS PATCH]", e);
    return fail("Terjadi kesalahan di server.", 500);
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const auth = await apiRequireRole("admin");
  if (auth.error) return auth.error;

  const id = parseId((await params).id);
  if (!id) return fail("ID tidak valid.");

  try {
    const [res] = await pool.execute<ResultSetHeader>("DELETE FROM rooms WHERE id = ?", [id]);
    if (res.affectedRows === 0) return fail("Kamar tidak ditemukan.", 404);
  } catch (e) {
    if (dbErrorCode(e) === "ER_ROW_IS_REFERENCED_2") {
      return fail("Kamar sudah dipakai pada reservasi. Ubah statusnya ke Perawatan saja.", 409);
    }
    console.error("[ROOMS DELETE]", e);
    return fail("Terjadi kesalahan di server.", 500);
  }
  return NextResponse.json({ ok: true });
}
