import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { apiRequireRole } from "@/lib/api-auth";

export const runtime = "nodejs";
const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function POST(req: Request) {
  const auth = await apiRequireRole("admin");
  if (auth.error) return auth.error;
  const cloud = process.env.CLOUDINARY_CLOUD_NAME;
  const key = process.env.CLOUDINARY_API_KEY;
  const secret = process.env.CLOUDINARY_API_SECRET;
  if (!cloud || !key || !secret) return NextResponse.json({ error: "Konfigurasi Cloudinary belum diisi." }, { status: 503 });
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Pilih file foto terlebih dahulu." }, { status: 400 });
  if (!ALLOWED.has(file.type)) return NextResponse.json({ error: "Format foto harus JPG, PNG, atau WEBP." }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "Ukuran foto maksimal 5 MB." }, { status: 400 });
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const folder = "hotel-rosemary/room-types";
  const signature = createHash("sha1").update(`folder=${folder}&timestamp=${timestamp}${secret}`).digest("hex");
  const upload = new FormData();
  upload.append("file", file);
  upload.append("api_key", key);
  upload.append("timestamp", timestamp);
  upload.append("folder", folder);
  upload.append("signature", signature);
  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, { method: "POST", body: upload });
  const data = await response.json();
  if (!response.ok || !data.secure_url) {
    console.error("[CLOUDINARY UPLOAD]", data);
    return NextResponse.json({ error: "Upload foto gagal. Coba lagi." }, { status: 502 });
  }
  return NextResponse.json({ url: data.secure_url });
}
