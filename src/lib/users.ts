import "server-only";
import type { RowDataPacket } from "mysql2";
import { pool } from "./db";
import type { Role } from "./roles";

export const PAGE_SIZE = 10;

export type UserRow = {
  id: number;
  username: string;
  fullName: string;
  role: Role;
  isActive: boolean;
  createdAt: string;
};

const dateFmt = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeZone: "Asia/Jakarta",
});

export async function listUsers(q: string, requestedPage: number) {
  const escaped = q.replace(/[\\%_]/g, "\\$&");
  const where = q ? "WHERE username LIKE ? OR full_name LIKE ?" : "";
  const params = q ? [`%${escaped}%`, `%${escaped}%`] : [];

  const [countRows] = await pool.query<RowDataPacket[]>(
    `SELECT COUNT(*) AS total FROM users ${where}`,
    params
  );
  const total = Number(countRows[0].total);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(Math.max(1, requestedPage), totalPages);

  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT id, username, full_name, role, is_active, created_at
     FROM users ${where} ORDER BY id DESC LIMIT ? OFFSET ?`,
    [...params, PAGE_SIZE, (page - 1) * PAGE_SIZE]
  );

  const users: UserRow[] = rows.map((r) => ({
    id: r.id,
    username: r.username,
    fullName: r.full_name,
    role: r.role as Role,
    isActive: Boolean(r.is_active),
    createdAt: dateFmt.format(new Date(r.created_at)),
  }));

  return { users, total, page, totalPages };
}
