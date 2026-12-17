"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatRupiah } from "@/lib/format";
import { Modal, ErrorBox, ghostBtn, dangerBtn } from "@/components/admin/ui";
import PaymentFields, { newDraft, draftToInput, type PaymentDraft } from "./PaymentFields";

// Batalkan reservasi. Kalau sudah ada uang muka: dikembalikan (dicatat sebagai refund) atau hangus.
export default function CancelReservationButton({
  reservationId,
  guestName,
  paid,
}: {
  reservationId: number;
  guestName: string;
  paid: number;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState<"refund" | "forfeit">("refund");
  const [draft, setDraft] = useState<PaymentDraft>(() => newDraft(paid));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit() {
    setError("");
    if (paid > 0 && choice === "refund" && draft.method === "transfer" && draft.bankName.trim().length < 2) {
      return setError("Isi nama bank untuk pengembalian lewat transfer.");
    }

    setLoading(true);
    try {
      const body =
        paid > 0
          ? {
              action: "cancel",
              refund: choice === "refund",
              payment: choice === "refund" ? draftToInput(draft, "refund") : undefined,
            }
          : { action: "cancel" };

      const res = await fetch(`/api/resepsionis/reservations/${reservationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Terjadi kesalahan.");
        return;
      }
      setOpen(false);
      router.refresh();
    } catch {
      setError("Tidak dapat terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button className={ghostBtn} onClick={() => { setError(""); setOpen(true); }}>
        Batalkan
      </button>

      {open && (
        <Modal title="Batalkan Reservasi" onClose={() => setOpen(false)}>
          <div className="space-y-4">
            <p className="text-sm">
              Batalkan reservasi {guestName}? Kamar akan tersedia lagi.
            </p>

            {paid > 0 && (
              <div className="space-y-3 rounded-lg bg-[var(--ivory)] p-4">
                <p className="text-sm">
                  Sudah ada pembayaran <strong>{formatRupiah(paid)}</strong>. Bagaimana
                  penanganannya?
                </p>
                <label className="flex items-start gap-2 text-sm">
                  <input
                    type="radio"
                    name="cancel-choice"
                    className="mt-1"
                    checked={choice === "refund"}
                    onChange={() => setChoice("refund")}
                  />
                  <span>
                    Dikembalikan ke tamu
                    <span className="block text-xs opacity-70">
                      Dicatat sebagai pengembalian dana, lengkap dengan struk.
                    </span>
                  </span>
                </label>
                <label className="flex items-start gap-2 text-sm">
                  <input
                    type="radio"
                    name="cancel-choice"
                    className="mt-1"
                    checked={choice === "forfeit"}
                    onChange={() => setChoice("forfeit")}
                  />
                  <span>
                    Hangus (tidak dikembalikan)
                    <span className="block text-xs opacity-70">
                      Uang tetap tercatat sebagai pendapatan hotel.
                    </span>
                  </span>
                </label>

                {choice === "refund" && (
                  <div className="border-t border-black/10 pt-3">
                    <PaymentFields draft={draft} onChange={setDraft} mode="refund" fixedAmount />
                  </div>
                )}
              </div>
            )}

            <ErrorBox message={error} />
            <div className="flex justify-end gap-2">
              <button className={ghostBtn} onClick={() => setOpen(false)}>
                Kembali
              </button>
              <button className={dangerBtn} disabled={loading} onClick={submit}>
                {loading ? "Memproses..." : "Ya, batalkan"}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
