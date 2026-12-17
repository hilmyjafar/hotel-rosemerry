"use client";

import { formatRupiah } from "@/lib/format";
import { BANK_OPTIONS } from "@/lib/labels";
import { inputClass } from "@/components/admin/ui";

export type PaymentDraft = {
  amount: string;
  method: "cash" | "transfer";
  bankName: string;
  referenceNo: string;
  cashReceived: string;
};

export function newDraft(amount = 0): PaymentDraft {
  return {
    amount: amount > 0 ? String(amount) : "",
    method: "cash",
    bankName: "",
    referenceNo: "",
    cashReceived: "",
  };
}

// Uang diterima yang dikosongkan dianggap uang pas
function receivedOf(d: PaymentDraft): number {
  const amount = Number(d.amount) || 0;
  return d.cashReceived.trim() === "" ? amount : Number(d.cashReceived);
}

export function draftToInput(d: PaymentDraft, mode: "payment" | "refund" = "payment") {
  const amount = Number(d.amount);
  const cash = d.method === "cash";
  return {
    amount,
    method: d.method,
    bankName: cash ? null : d.bankName.trim(),
    referenceNo: cash ? null : d.referenceNo.trim() || null,
    cashReceived: cash && mode === "payment" ? receivedOf(d) : null,
  };
}

// Kembalian untuk pembayaran cash (null kalau bukan cash)
export function changeOf(d: PaymentDraft): number | null {
  if (d.method !== "cash") return null;
  const received = receivedOf(d);
  return Number.isFinite(received) ? received - (Number(d.amount) || 0) : null;
}

const chipClass =
  "rounded-full border border-black/15 px-3 py-1 text-xs transition hover:bg-black/5";

export default function PaymentFields({
  draft,
  onChange,
  mode = "payment",
  fixedAmount = false,
  quick = [],
  maxAmount,
}: {
  draft: PaymentDraft;
  onChange: (d: PaymentDraft) => void;
  mode?: "payment" | "refund";
  fixedAmount?: boolean;
  quick?: { label: string; value: number }[];
  maxAmount?: number;
}) {
  const set = (patch: Partial<PaymentDraft>) => onChange({ ...draft, ...patch });
  const change = changeOf(draft);
  const amount = Number(draft.amount) || 0;

  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm font-medium">Metode pembayaran</p>
        <div className="mt-1.5 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Metode pembayaran">
          {(["cash", "transfer"] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={draft.method === m}
              onClick={() => set({ method: m })}
              className={`rounded-lg px-4 py-2.5 text-sm font-medium transition ${
                draft.method === m
                  ? "bg-[var(--forest)] text-white"
                  : "border border-black/15 hover:bg-black/5"
              }`}
            >
              {m === "cash" ? "Cash" : "Transfer"}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium">
          Jumlah (Rp)
          <input
            type="number"
            min={1}
            max={maxAmount}
            step={1}
            className={inputClass}
            value={draft.amount}
            onChange={(e) => set({ amount: e.target.value })}
            disabled={fixedAmount}
            required
          />
        </label>
        {!fixedAmount && quick.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {quick.map((q) => (
              <button
                key={q.label}
                type="button"
                className={chipClass}
                onClick={() => set({ amount: String(q.value) })}
              >
                {q.label} ({formatRupiah(q.value)})
              </button>
            ))}
          </div>
        )}
      </div>

      {draft.method === "cash" && mode === "payment" && (
        <div>
          <label className="block text-sm font-medium">
            Uang diterima (Rp)
            <input
              type="number"
              min={0}
              step={1}
              className={inputClass}
              value={draft.cashReceived}
              placeholder={amount ? String(amount) : "Kosongkan jika uang pas"}
              onChange={(e) => set({ cashReceived: e.target.value })}
            />
          </label>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button type="button" className={chipClass} onClick={() => set({ cashReceived: "" })}>
              Uang pas
            </button>
            {[50000, 100000, 200000, 500000].map((v) => (
              <button
                key={v}
                type="button"
                className={chipClass}
                onClick={() => set({ cashReceived: String(v) })}
              >
                {formatRupiah(v)}
              </button>
            ))}
          </div>
          {change !== null && (
            <p
              className={`mt-2 text-sm ${change < 0 ? "text-red-700" : "text-[var(--forest)]"}`}
            >
              {change < 0
                ? `Uang diterima kurang ${formatRupiah(-change)}`
                : `Kembalian: ${formatRupiah(change)}`}
            </p>
          )}
        </div>
      )}

      {draft.method === "transfer" && (
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm font-medium">
            Bank
            <input
              list="bank-list"
              className={inputClass}
              value={draft.bankName}
              onChange={(e) => set({ bankName: e.target.value })}
              maxLength={50}
              placeholder="Pilih atau ketik"
            />
            <datalist id="bank-list">
              {BANK_OPTIONS.map((b) => (
                <option key={b} value={b} />
              ))}
            </datalist>
          </label>
          <label className="block text-sm font-medium">
            No. referensi (opsional)
            <input
              className={inputClass}
              value={draft.referenceNo}
              onChange={(e) => set({ referenceNo: e.target.value })}
              maxLength={60}
            />
          </label>
        </div>
      )}
    </div>
  );
}
