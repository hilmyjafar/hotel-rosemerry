import "server-only";
import { NextResponse } from "next/server";
import { getCurrentUser, type CurrentUser } from "./auth";
import type { Role } from "./roles";

type ApiAuth =
  | { user: CurrentUser; error?: undefined }
  | { error: NextResponse; user?: undefined };

// Pemeriksaan hak akses untuk API (Route Handler). Selalu dipanggil di awal.
export async function apiRequireRole(role: Role): Promise<ApiAuth> {
  const user = await getCurrentUser();
  if (!user) {
    return { error: NextResponse.json({ error: "Belum login." }, { status: 401 }) };
  }
  if (user.role !== role) {
    return { error: NextResponse.json({ error: "Tidak punya akses." }, { status: 403 }) };
  }
  return { user };
}
