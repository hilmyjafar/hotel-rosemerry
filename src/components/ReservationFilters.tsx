"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { inputClass, primaryBtn, ghostBtn } from "@/components/admin/ui";

export default function ReservationFilters({
  basePath,
  q,
  status,
  statusOptions,
  from,
  to,
  showDates = false,
}: {
  basePath: string;
  q: string;
  status: string;
  statusOptions: { value: string; label: string }[];
  from?: string;
  to?: string;
  showDates?: boolean;
}) {
  const router = useRouter();
  const [qv, setQv] = useState(q);
  const [sv, setSv] = useState(status);
  const [fv, setFv] = useState(from ?? "");
  const [tv, setTv] = useState(to ?? "");

  function apply(e: React.FormEvent) {
    e.preventDefault();
    const sp = new URLSearchParams();
    if (qv.trim()) sp.set("q", qv.trim());
    if (sv) sp.set("status", sv);
    if (showDates && fv) sp.set("from", fv);
    if (showDates && tv) sp.set("to", tv);
    const qs = sp.toString();
    router.push(qs ? `${basePath}?${qs}` : basePath);
  }

  function reset() {
    setQv("");
    setSv("");
    setFv("");
    setTv("");
    router.push(basePath);
  }

  return (
    <form onSubmit={apply} className="flex flex-wrap items-end gap-3">
      <label className="text-sm font-medium">
        Cari
        <input
          value={qv}
          onChange={(e) => setQv(e.target.value)}
          placeholder="Kode, nama tamu, atau kamar..."
          className={`${inputClass} w-64`}
        />
      </label>
      <label className="text-sm font-medium">
        Status
        <select value={sv} onChange={(e) => setSv(e.target.value)} className={`${inputClass} w-40`}>
          <option value="">Semua</option>
          {statusOptions.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </label>
      {showDates && (
        <>
          <label className="text-sm font-medium">
            Check-in dari
            <input type="date" value={fv} onChange={(e) => setFv(e.target.value)} className={`${inputClass} w-44`} />
          </label>
          <label className="text-sm font-medium">
            Sampai
            <input type="date" value={tv} onChange={(e) => setTv(e.target.value)} className={`${inputClass} w-44`} />
          </label>
        </>
      )}
      <button type="submit" className={primaryBtn}>
        Terapkan
      </button>
      <button type="button" className={ghostBtn} onClick={reset}>
        Reset
      </button>
    </form>
  );
}
