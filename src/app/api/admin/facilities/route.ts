import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import { apiRequireRole } from "@/lib/api-auth";
import { fail, readJson, dbErrorCode } from "@/lib/api-utils";
import { checkName } from "@/lib/catalog-validation";

export async function POST(req: Request) {
  const auth = await apiRequireRole("admin");
  if (auth.error) return auth.error;

  const body = await readJson(req);
  if (!body) return fail("Permintaan tidak valid.");
  const err = checkName(body.name, "Nama fasilitas", 80);
  if (err) return fail(err);

  try {
    await pool.execute("INSERT INTO facilities (name) VALUES (?)", [
      (body.name as string).trim(),
    ]);
  } catch (e) {
    if (dbErrorCode(e) === "ER_DUP_ENTRY") return fail("Fasilitas sudah ada.", 409);
    console.error("[FACILITIES POST]", e);
    return fail("Terjadi kesalahan di server.", 500);
  }
  return NextResponse.json({ ok: true }, { status: 201 });
}
