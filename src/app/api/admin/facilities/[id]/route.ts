import { NextResponse } from "next/server";
import type { ResultSetHeader } from "mysql2";
import { pool } from "@/lib/db";
import { apiRequireRole } from "@/lib/api-auth";
import { fail, readJson, parseId, dbErrorCode } from "@/lib/api-utils";
import { checkName } from "@/lib/catalog-validation";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  const auth = await apiRequireRole("admin");
  if (auth.error) return auth.error;

  const id = parseId((await params).id);
  if (!id) return fail("ID tidak valid.");

  const body = await readJson(req);
  if (!body) return fail("Permintaan tidak valid.");
  const err = checkName(body.name, "Nama fasilitas", 80);
  if (err) return fail(err);

  try {
    await pool.execute("UPDATE facilities SET name = ? WHERE id = ?", [
      (body.name as string).trim(),
      id,
    ]);
  } catch (e) {
    if (dbErrorCode(e) === "ER_DUP_ENTRY") return fail("Fasilitas sudah ada.", 409);
    console.error("[FACILITIES PATCH]", e);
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
    // Relasi di room_type_facilities ikut terhapus otomatis (ON DELETE CASCADE)
    const [res] = await pool.execute<ResultSetHeader>(
      "DELETE FROM facilities WHERE id = ?",
      [id]
    );
    if (res.affectedRows === 0) return fail("Fasilitas tidak ditemukan.", 404);
  } catch (e) {
    console.error("[FACILITIES DELETE]", e);
    return fail("Terjadi kesalahan di server.", 500);
  }
  return NextResponse.json({ ok: true });
}
