"use client";

import { primaryBtn } from "@/components/admin/ui";

export default function PrintButton() {
  return (
    <button className={`${primaryBtn} print:hidden`} onClick={() => window.print()}>
      Cetak / Simpan PDF
    </button>
  );
}
