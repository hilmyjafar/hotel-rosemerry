export type Role = "admin" | "resepsionis" | "manager";

export const ROLES: Role[] = ["admin", "resepsionis", "manager"];

// Halaman tujuan setelah login, sesuai role
export const ROLE_HOME: Record<Role, string> = {
  admin: "/admin",
  resepsionis: "/resepsionis",
  manager: "/manager",
};
