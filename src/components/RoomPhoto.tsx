"use client";

import { useState } from "react";

// Foto kamar dari link. Kalau kosong atau gagal dimuat, tampil gambar pengganti.
export default function RoomPhoto({
  url,
  alt,
  className = "",
}: {
  url: string;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!url || failed) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-[var(--ivory)] to-[var(--gold)]/30 ${className}`}
        aria-label={alt}
      >
        <span className="px-4 text-center font-[family-name:var(--font-display)] text-lg text-[var(--forest)]/60">
          {alt}
        </span>
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}
