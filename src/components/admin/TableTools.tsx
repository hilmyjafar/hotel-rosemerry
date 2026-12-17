"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ghostBtn } from "./ui";

export function SearchBox({
  basePath,
  q,
  placeholder,
}: {
  basePath: string;
  q: string;
  placeholder: string;
}) {
  const router = useRouter();
  const [value, setValue] = useState(q);

  return (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        const term = value.trim();
        router.push(term ? `${basePath}?q=${encodeURIComponent(term)}` : basePath);
      }}
    >
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={placeholder}
        className="w-64 rounded-md border border-black/15 bg-white px-3 py-2 text-sm outline-none focus:border-[var(--forest)]"
      />
      <button type="submit" className={ghostBtn}>
        Cari
      </button>
    </form>
  );
}

export function Pagination({
  basePath,
  q,
  page,
  totalPages,
  total,
  label,
}: {
  basePath: string;
  q: string;
  page: number;
  totalPages: number;
  total: number;
  label: string;
}) {
  function href(p: number) {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    params.set("page", String(p));
    return `${basePath}?${params.toString()}`;
  }

  return (
    <div className="flex items-center justify-between text-sm">
      <p className="opacity-70">
        {total} {label} &middot; Halaman {page} dari {totalPages}
      </p>
      <div className="flex gap-2">
        {page > 1 ? (
          <Link href={href(page - 1)} className={ghostBtn}>
            Sebelumnya
          </Link>
        ) : (
          <span className={`${ghostBtn} pointer-events-none opacity-40`}>Sebelumnya</span>
        )}
        {page < totalPages ? (
          <Link href={href(page + 1)} className={ghostBtn}>
            Berikutnya
          </Link>
        ) : (
          <span className={`${ghostBtn} pointer-events-none opacity-40`}>Berikutnya</span>
        )}
      </div>
    </div>
  );
}
