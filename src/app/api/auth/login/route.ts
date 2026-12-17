import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import type { RowDataPacket } from "mysql2";
import { pool } from "@/lib/db";
import { createSession } from "@/lib/session";
import { BCRYPT_ROUNDS, verifyPassword } from "@/lib/password";
import { ROLE_HOME, type Role } from "@/lib/roles";

// Hash palsu: supaya waktu respons sama baik username ada maupun tidak
const DUMMY_HASH = bcrypt.hashSync("hash-palsu-untuk-timing", BCRYPT_ROUNDS);

export async function POST(req: Request) {
  try {
    let body: { username?: unknown; password?: unknown };
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
    }

    const username =
      typeof body.username === "string" ? body.username.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!username || !password || username.length > 50 || password.length > 100) {
      return NextResponse.json(
        { error: "Nama pengguna dan kata sandi wajib diisi." },
        { status: 400 }
      );
    }

    const [rows] = await pool.execute<RowDataPacket[]>(
      "SELECT id, password_hash, role, is_active FROM users WHERE username = ? LIMIT 1",
      [username]
    );
    const user = rows[0];

    const valid = await verifyPassword(password, user?.password_hash ?? DUMMY_HASH);

    if (!user || !valid || !user.is_active) {
      return NextResponse.json(
        { error: "Nama pengguna atau kata sandi salah, atau akun tidak aktif." },
        { status: 401 }
      );
    }

    await pool.execute("UPDATE users SET last_login_at = NOW() WHERE id = ?", [user.id]);
    await createSession({ userId: user.id, role: user.role as Role });

    return NextResponse.json({ redirectTo: ROLE_HOME[user.role as Role] });
  } catch (err) {
    console.error("[LOGIN ERROR]", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan di server. Cek terminal." },
      { status: 500 }
    );
  }
}
