"use client";

import { useRef, useState } from "react";
import RoomPhoto from "@/components/RoomPhoto";
import { ghostBtn } from "./ui";

export type PhotoValue = { data?: string; remove?: boolean };

// Foto dikecilkan di browser (maks. 1000 px, JPEG) sebelum dikirim,
// jadi file besar dari kamera HP pun aman.
async function toSmallJpeg(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1000 / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();

  for (const quality of [0.82, 0.7, 0.55, 0.4]) {
    const url = canvas.toDataURL("image/jpeg", quality);
    // 4/3 = ukuran base64 dibanding byte asli
    if (url.length * 0.75 < 600_000) return url;
  }
  throw new Error("terlalu besar");
}

export default function PhotoField({
  currentUrl,
  alt,
  onChange,
}: {
  currentUrl: string;
  alt: string;
  onChange: (v: PhotoValue) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [removed, setRemoved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const shown = preview ?? (removed ? "" : currentUrl);
  const hasPhoto = Boolean(shown);

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError("");

    if (!file.type.startsWith("image/")) {
      return setError("File harus berupa gambar (JPG, PNG, atau WebP).");
    }
    if (file.size > 20 * 1024 * 1024) {
      return setError("File terlalu besar (maksimal 20 MB).");
    }

    setBusy(true);
    try {
      const data = await toSmallJpeg(file);
      setPreview(data);
      setRemoved(false);
      onChange({ data });
    } catch {
      setError("Foto tidak bisa diproses. Coba format JPG, PNG, atau WebP.");
    } finally {
      setBusy(false);
    }
  }

  function onRemove() {
    setPreview(null);
    setError("");
    if (currentUrl) {
      setRemoved(true);
      onChange({ remove: true });
    } else {
      onChange({});
    }
  }

  return (
    <div>
      <p className="text-sm font-medium">Foto kamar (opsional)</p>
      <div className="mt-1.5 overflow-hidden rounded-lg ring-1 ring-black/10">
        <RoomPhoto url={shown} alt={alt || "Foto kamar"} className="h-36 w-full" />
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-2">
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={onPick}
        />
        <button
          type="button"
          className={ghostBtn}
          disabled={busy}
          onClick={() => inputRef.current?.click()}
        >
          {busy ? "Memproses..." : hasPhoto ? "Ganti foto" : "Pilih foto"}
        </button>
        {hasPhoto && (
          <button type="button" className="text-xs underline" onClick={onRemove}>
            Hapus foto
          </button>
        )}
        <span className="text-xs opacity-60">JPG, PNG, atau WebP. Dikecilkan otomatis.</span>
      </div>
      {error && <p className="mt-1.5 text-xs text-red-700">{error}</p>}
    </div>
  );
}
