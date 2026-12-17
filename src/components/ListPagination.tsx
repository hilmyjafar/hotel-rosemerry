import Link from "next/link";
import { ghostBtn } from "./styles";

// Pagination yang membawa semua filter di URL (q, status, tanggal, dan lainnya)
export default function ListPagination({
  basePath,
  params,
  page,
  totalPages,
  total,
  label,
}: {
  basePath: string;
  params: Record<string, string | undefined>;
  page: number;
  totalPages: number;
  total: number;
  label: string;
}) {
  function href(p: number) {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) sp.set(k, v);
    sp.set("page", String(p));
    return `${basePath}?${sp.toString()}`;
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
