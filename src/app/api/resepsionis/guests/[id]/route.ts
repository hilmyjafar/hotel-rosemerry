import { NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2";
import { pool } from "@/lib/db";
import { apiRequireRole } from "@/lib/api-auth";
import { fail, readJson, parseId } from "@/lib/api-utils";
import {
  checkName,
  checkOptionalText,
  checkEmailOptional,
  textOrNull,
} from "@/lib/catalog-validation";
import { checkPhoneRequired } from "@/lib/reception-validation";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  const auth = await apiRequireRole("resepsionis");
  if (auth.error) return auth.error;

  const id = parseId((await params).id);
  if (!id) return fail("ID tidak valid.");

  const body = await readJson(req);
  if (!body) return fail("Permintaan tidak valid.");

  const err =
    checkName(body.fullName, "Nama lengkap", 100) ??
    checkPhoneRequired(body.phone) ??
    checkEmailOptional(body.email) ??
    checkOptionalText(body.address, "Alamat", 500);
  if (err) return fail(err);

  try {
    const [rows] = await pool.execute<RowDataPacket[]>(
      "SELECT id FROM guests WHERE id = ? LIMIT 1",
      [id]
    );
    if (!rows[0]) return fail("Tamu tidak ditemukan.", 404);

    await pool.execute(
      "UPDATE guests SET full_name = ?, phone = ?, email = ?, address = ? WHERE id = ?",
      [
        (body.fullName as string).trim(),
        (body.phone as string).trim(),
        textOrNull(body.email),
        textOrNull(body.address),
        id,
      ]
    );
  } catch (e) {
    console.error("[GUESTS PATCH]", e);
    return fail("Terjadi kesalahan di server.", 500);
  }
  return NextResponse.json({ ok: true });
}
