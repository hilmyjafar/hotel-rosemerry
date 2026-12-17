"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatRupiah } from "@/lib/format";
import { Modal, ErrorBox, primaryBtn, ghostBtn } from "@/components/admin/ui";
import PaymentFields, {
  newDraft,
  draftToInput,
  changeOf,
  type PaymentDraft,
} from "./PaymentFields";

type Result = { paymentId: number | null; invoiceId: number | null; change: number | null };

// mode "pay": catat pembayaran saja
// mode "checkout": bayar sisa tagihan lalu check-out dalam satu langkah
export default function PaymentModal({
  reservationId,
  guestName,
  remaining,
  mode,
  onClose,
}: {
  reservationId: number;
  guestName: string;
  remaining: number;
  mode: "pay" | "checkout";
  onClose: () => void;
}) {
  const router = useRouter();
  const [draft, setDraft] = useState<PaymentDraft>(() => newDraft(remaining));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Result | null>(null);

  const checkout = mode === "checkout";

  function finish() {
    onClose();
    if (result) router.refresh();
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const amount = Number(draft.amount);
    if (!Number.isInteger(amount) || amount < 1) return setError("Isi jumlah pembayaran.");
    if (amount > remaining) return setError(`Jumlah melebihi sisa tagihan (${formatRupiah(remaining)}).`);
    if (draft.method === "transfer" && draft.bankName.trim().length < 2) {
      return setError("Isi nama bank untuk pembayaran transfer.");
    }
    const change = changeOf(draft);
    if (change !== null && change < 0) return setError("Uang yang diterima kurang.");

    setLoading(true);
    try {
      const input = draftToInput(draft);
      const res = await fetch(
        checkout
          ? `/api/resepsionis/reservations/${reservationId}`
          : `/api/resepsionis/reservations/${reservationId}/payments`,
        {
          method: checkout ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(checkout ? { action: "check-out", payment: input } : input),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Terjadi kesalahan.");
        return;
      }
      setResult({
        paymentId: data.paymentId ?? null,
        invoiceId: data.invoiceId ?? null,
        change,
      });
    } catch {
      setError("Tidak dapat terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }

  if (result) {
    return (
      <Modal title={checkout ? "Check-out Berhasil" : "Pembayaran Tercatat"} onClose={finish}>
        <div className="space-y-4">
          <p className="rounded-md bg-[var(--forest)]/10 px-3 py-2 text-sm text-[var(--forest)]">
            {checkout
              ? `Pembayaran tercatat dan ${guestName} sudah check-out. Invoice terbit otomatis.`
              : "Pembayaran berhasil dicatat."}
          </p>
          {result.change !== null && result.change > 0 && (
            <p className="text-sm">
              Kembalian untuk tamu: <strong>{formatRupiah(result.change)}</strong>
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            {result.paymentId && (
              <Link href={`/resepsionis/struk/${result.paymentId}`} className={primaryBtn}>
                Cetak Struk
              </Link>
            )}
            {result.invoiceId && (
              <Link href={`/resepsionis/invoice/${result.invoiceId}`} className={ghostBtn}>
                Lihat Invoice
              </Link>
            )}
            <button className={ghostBtn} onClick={finish}>
              Tutup
            </button>
          </div>
        </div>
      </Modal>
    );
  }

  return (
    <Modal title={checkout ? "Bayar & Check-out" : "Catat Pembayaran"} onClose={onClose}>
      <form className="space-y-4" onSubmit={submit}>
        <p className="text-sm">
          {guestName} &middot; sisa tagihan <strong>{formatRupiah(remaining)}</strong>
        </p>
        {checkout && (
          <p className="rounded-md bg-[var(--gold)]/15 px-3 py-2 text-xs">
            Check-out hanya bisa setelah tagihan lunas, jadi jumlah pembayaran harus sebesar sisa
            tagihan.
          </p>
        )}

        <PaymentFields
          draft={draft}
          onChange={setDraft}
          fixedAmount={checkout}
          maxAmount={remaining}
          quick={
            checkout || remaining < 2
              ? []
              : [
                  { label: "Lunas", value: remaining },
                  { label: "50%", value: Math.round(remaining / 2) },
                ]
          }
        />

        <ErrorBox message={error} />
        <div className="flex justify-end gap-2">
          <button type="button" className={ghostBtn} onClick={onClose}>
            Batal
          </button>
          <button type="submit" className={primaryBtn} disabled={loading}>
            {loading ? "Memproses..." : checkout ? "Bayar & Check-out" : "Simpan Pembayaran"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
