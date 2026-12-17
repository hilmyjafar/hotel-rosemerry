import { NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2";
import { pool } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { hashPassword, verifyPassword } from "@/lib/password";
import { checkPassword } from "@/lib/validation";
import { fail, readJson } from "@/lib/api-utils";

// Semua role yang sudah login boleh mengganti kata sandinya sendiri
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return fail("Belum login.", 401);

  const body = await readJson(req);
  if (!body) return fail("Permintaan tidak valid.");

  const current = body.currentPassword;
  const next = body.newPassword;
  if (typeof current !== "string" || !current || current.length > 100) {
    return fail("Kata sandi saat ini wajib diisi.");
  }
  const err = checkPassword(next);
  if (err) return fail(err);
  if (current === next) return fail("Kata sandi baru harus berbeda dari yang lama.");

  try {
    const [rows] = await pool.execute<RowDataPacket[]>(
      "SELECT password_hash FROM users WHERE id = ? LIMIT 1",
      [user.id]
    );
    const hash = rows[0]?.password_hash as string | undefined;
    if (!hash || !(await verifyPassword(current, hash))) {
      return fail("Kata sandi saat ini salah.");
    }

    const newHash = await hashPassword(next as string);
    await pool.execute("UPDATE users SET password_hash = ? WHERE id = ?", [newHash, user.id]);
  } catch (e) {
    console.error("[CHANGE PASSWORD]", e);
    return fail("Terjadi kesalahan di server.", 500);
  }
  return NextResponse.json({ ok: true });
}
