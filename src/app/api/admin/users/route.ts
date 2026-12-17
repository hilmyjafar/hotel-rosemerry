import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { pool } from "@/lib/db";
import { apiRequireRole } from "@/lib/api-auth";
import {
  checkUsername,
  checkFullName,
  checkPassword,
  checkRole,
} from "@/lib/validation";

// Buat akun baru (hanya admin)
export async function POST(req: Request) {
  const auth = await apiRequireRole("admin");
  if (auth.error) return auth.error;

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }

  const err =
    checkUsername(body.username) ??
    checkFullName(body.fullName) ??
    checkPassword(body.password) ??
    checkRole(body.role);
  if (err) return NextResponse.json({ error: err }, { status: 400 });

  try {
    const hash = await bcrypt.hash(body.password as string, 10);
    await pool.execute(
      "INSERT INTO users (username, full_name, password_hash, role) VALUES (?, ?, ?, ?)",
      [body.username as string, (body.fullName as string).trim(), hash, body.role as string]
    );
  } catch (e) {
    if ((e as { code?: string }).code === "ER_DUP_ENTRY") {
      return NextResponse.json({ error: "Nama pengguna sudah dipakai." }, { status: 409 });
    }
    console.error("[USERS POST]", e);
    return NextResponse.json({ error: "Terjadi kesalahan di server." }, { status: 500 });
  }

  return NextResponse.json({ ok: true }, { status: 201 });
}
