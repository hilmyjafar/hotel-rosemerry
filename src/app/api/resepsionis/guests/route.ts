import { NextResponse } from "next/server";
import type { ResultSetHeader } from "mysql2";
import { pool } from "@/lib/db";
import { apiRequireRole } from "@/lib/api-auth";
import { fail, readJson } from "@/lib/api-utils";
import {
  checkName,
  checkOptionalText,
  checkEmailOptional,
  textOrNull,
} from "@/lib/catalog-validation";
import { checkPhoneRequired } from "@/lib/reception-validation";

export async function POST(req: Request) {
  const auth = await apiRequireRole("resepsionis");
  if (auth.error) return auth.error;

  const body = await readJson(req);
  if (!body) return fail("Permintaan tidak valid.");

  const err =
    checkName(body.fullName, "Nama lengkap", 100) ??
    checkPhoneRequired(body.phone) ??
    checkEmailOptional(body.email) ??
    checkOptionalText(body.address, "Alamat", 500);
  if (err) return fail(err);

  try {
    const [res] = await pool.execute<ResultSetHeader>(
      "INSERT INTO guests (full_name, phone, email, address) VALUES (?, ?, ?, ?)",
      [
        (body.fullName as string).trim(),
        (body.phone as string).trim(),
        textOrNull(body.email),
        textOrNull(body.address),
      ]
    );
    return NextResponse.json({ ok: true, id: res.insertId }, { status: 201 });
  } catch (e) {
    console.error("[GUESTS POST]", e);
    return fail("Terjadi kesalahan di server.", 500);
  }
}
