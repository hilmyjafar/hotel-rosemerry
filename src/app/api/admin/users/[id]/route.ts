import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import type { RowDataPacket } from "mysql2";
import { pool } from "@/lib/db";
import { apiRequireRole } from "@/lib/api-auth";
import { checkFullName, checkPassword, checkRole } from "@/lib/validation";

// Edit nama, ubah role, aktif/nonaktif, atau reset password (hanya admin)
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await apiRequireRole("admin");
  if (auth.error) return auth.error;

  const { id: idParam } = await params;
  const id = Number(idParam);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "ID tidak valid." }, { status: 400 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }

  try {
    const [rows] = await pool.execute<RowDataPacket[]>(
      "SELECT id, role FROM users WHERE id = ? LIMIT 1",
      [id]
    );
    const target = rows[0];
    if (!target) {
      return NextResponse.json({ error: "Pengguna tidak ditemukan." }, { status: 404 });
    }

    const isSelf = id === auth.user.id;
    const sets: string[] = [];
    const values: (string | number)[] = [];

    if (body.fullName !== undefined) {
      const err = checkFullName(body.fullName);
      if (err) return NextResponse.json({ error: err }, { status: 400 });
      sets.push("full_name = ?");
      values.push((body.fullName as string).trim());
    }

    if (body.role !== undefined) {
      const err = checkRole(body.role);
      if (err) return NextResponse.json({ error: err }, { status: 400 });
      if (isSelf && body.role !== target.role) {
        return NextResponse.json(
          { error: "Tidak bisa mengubah role akunmu sendiri." },
          { status: 400 }
        );
      }
      sets.push("role = ?");
      values.push(body.role as string);
    }

    if (body.isActive !== undefined) {
      if (typeof body.isActive !== "boolean") {
        return NextResponse.json({ error: "Status tidak valid." }, { status: 400 });
      }
      if (isSelf && !body.isActive) {
        return NextResponse.json(
          { error: "Tidak bisa menonaktifkan akunmu sendiri." },
          { status: 400 }
        );
      }
      sets.push("is_active = ?");
      values.push(body.isActive ? 1 : 0);
    }

    if (body.password !== undefined) {
      const err = checkPassword(body.password);
      if (err) return NextResponse.json({ error: err }, { status: 400 });
      sets.push("password_hash = ?");
      values.push(await bcrypt.hash(body.password as string, 10));
    }

    if (sets.length === 0) {
      return NextResponse.json({ error: "Tidak ada perubahan." }, { status: 400 });
    }

    values.push(id);
    await pool.execute(`UPDATE users SET ${sets.join(", ")} WHERE id = ?`, values);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[USERS PATCH]", e);
    return NextResponse.json({ error: "Terjadi kesalahan di server." }, { status: 500 });
  }
}
