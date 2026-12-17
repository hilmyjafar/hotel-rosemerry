import { NextResponse } from "next/server";
import type { ResultSetHeader } from "mysql2";
import { pool } from "@/lib/db";
import { apiRequireRole } from "@/lib/api-auth";
import { fail, readJson, dbErrorCode } from "@/lib/api-utils";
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

export async function POST(req: Request) {
  const auth = await apiRequireRole("admin");
  if (auth.error) return auth.error;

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

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [res] = await conn.execute<ResultSetHeader>(
      `INSERT INTO room_types
         (type_name, price_per_night, capacity, bed_type, description,
          photo_data, photo_mime, photo_updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ${photo ? "CURRENT_TIMESTAMP" : "NULL"})`,
      [
        (body.typeName as string).trim(),
        Math.round(body.pricePerNight as number),
        body.capacity as number,
        textOrNull(body.bedType),
        textOrNull(body.description),
        photo,
        photo ? "image/jpeg" : null,
      ]
    );
    await replaceRoomTypeFacilities(conn, res.insertId, facilityIds);
    await conn.commit();
  } catch (e) {
    await conn.rollback();
    const code = dbErrorCode(e);
    if (code === "ER_DUP_ENTRY") return fail("Nama tipe kamar sudah ada.", 409);
    if (code === "ER_NO_REFERENCED_ROW_2") return fail("Ada fasilitas yang tidak valid.");
    console.error("[ROOM-TYPES POST]", e);
    return fail("Terjadi kesalahan di server.", 500);
  } finally {
    conn.release();
  }
  return NextResponse.json({ ok: true }, { status: 201 });
}
