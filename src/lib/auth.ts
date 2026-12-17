import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import type { RowDataPacket } from "mysql2";
import { pool } from "./db";
import { readSession } from "./session";
import { ROLE_HOME, type Role } from "./roles";

export type CurrentUser = {
  id: number;
  username: string;
  fullName: string;
  role: Role;
};

// Cek ulang ke database setiap request, supaya akun yang dinonaktifkan
// atau diubah rolenya langsung berlaku tanpa menunggu cookie kedaluwarsa.
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await readSession();
  if (!session) return null;

  const [rows] = await pool.execute<RowDataPacket[]>(
    "SELECT id, username, full_name, role, is_active FROM users WHERE id = ? LIMIT 1",
    [session.userId]
  );
  const u = rows[0];
  if (!u || !u.is_active) return null;

  return {
    id: u.id,
    username: u.username,
    fullName: u.full_name,
    role: u.role as Role,
  };
});

// Dipanggil di layout tiap role. Ini pemeriksaan hak akses di server.
export async function requireRole(role: Role) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== role) redirect(ROLE_HOME[user.role]);
  return user;
}
