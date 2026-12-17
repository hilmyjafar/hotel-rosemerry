import { NextResponse } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { pool } from "@/lib/db";
import { apiRequireRole } from "@/lib/api-auth";
import { fail, readJson, parseId, dbErrorCode } from "@/lib/api-utils";
import {
  checkName,
  checkPrice,
  checkOptionalText,
  checkCapacity,
  parseIdList,
  textOrNull,
} from "@/lib/catalog-validation";
import { parsePhotoData } from "@/lib/photo-server";
import { replaceRoomTypeFacilities } from "@/lib/catalog";

type Ctx = { params: Promise<{ id: string }> };

// Edit penuh. Foto: kirim photoData untuk mengganti, removePhoto untuk menghapus,
// atau tidak kirim keduanya untuk membiarkan foto lama.
export async function PATCH(req: Request, { params }: Ctx) {
  const auth = await apiRequireRole("admin");
  if (auth.error) return auth.error;

  const id = parseId((await params).id);
  if (!id) return fail("ID tidak valid.");

  const body = await readJson(req);
  if (!body) return fail("Permintaan tidak valid.");

  const err =
    checkName(body.typeName, "Nama tipe kamar", 50) ??
    checkPrice(body.pricePerNight) ??
    checkCapacity(body.capacity) ??
    checkOptionalText(body.bedType, "Jenis tempat tidur", 30) ??
    checkOptionalText(body.description, "Deskripsi", 1000);
  if (err) return fail(err);
  const facilityIds = parseIdList(body.facilityIds);
  if (!facilityIds) return fail("Daftar fasilitas tidak valid.");

  let photo: Buffer | null = null;
  if (body.photoData !== undefined && body.photoData !== null && body.photoData !== "") {
    const p = parsePhotoData(body.photoData);
    if (!p.ok) return fail(p.error);
    photo = p.buffer;
  }
  const removePhoto = body.removePhoto === true;

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [exists] = await conn.execute<RowDataPacket[]>(
      "SELECT id FROM room_types WHERE id = ? LIMIT 1",
      [id]
    );
    if (!exists[0]) {
      await conn.rollback();
      return fail("Tipe kamar tidak ditemukan.", 404);
    }

    const values: (string | number | Buffer | null)[] = [
      (body.typeName as string).trim(),
      Math.round(body.pricePerNight as number),
      body.capacity as number,
      textOrNull(body.bedType),
      textOrNull(body.description),
    ];
    let photoSql = "";
    if (photo) {
      photoSql = ", photo_data = ?, photo_mime = 'image/jpeg', photo_updated_at = CURRENT_TIMESTAMP";
      values.push(photo);
    } else if (removePhoto) {
      photoSql = ", photo_data = NULL, photo_mime = NULL, photo_updated_at = NULL";
    }
    values.push(id);

    await conn.execute(
      `UPDATE room_types
       SET type_name = ?, price_per_night = ?, capacity = ?, bed_type = ?, description = ?${photoSql}
       WHERE id = ?`,
      values
    );
    await replaceRoomTypeFacilities(conn, id, facilityIds);
    await conn.commit();
  } catch (e) {
    await conn.rollback();
    const code = dbErrorCode(e);
    if (code === "ER_DUP_ENTRY") return fail("Nama tipe kamar sudah ada.", 409);
    if (code === "ER_NO_REFERENCED_ROW_2") return fail("Ada fasilitas yang tidak valid.");
    console.error("[ROOM-TYPES PATCH]", e);
    return fail("Terjadi kesalahan di server.", 500);
  } finally {
    conn.release();
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const auth = await apiRequireRole("admin");
  if (auth.error) return auth.error;

  const id = parseId((await params).id);
  if (!id) return fail("ID tidak valid.");

  try {
    const [cnt] = await pool.execute<RowDataPacket[]>(
      "SELECT COUNT(*) AS n FROM rooms WHERE room_type_id = ?",
      [id]
    );
    const n = Number(cnt[0].n);
    if (n > 0) {
      return fail(`Tipe kamar masih dipakai ${n} kamar. Pindahkan atau hapus kamarnya dulu.`, 409);
    }
    const [res] = await pool.execute<ResultSetHeader>(
      "DELETE FROM room_types WHERE id = ?",
      [id]
    );
    if (res.affectedRows === 0) return fail("Tipe kamar tidak ditemukan.", 404);
  } catch (e) {
    console.error("[ROOM-TYPES DELETE]", e);
    return fail("Terjadi kesalahan di server.", 500);
  }
  return NextResponse.json({ ok: true });
}
