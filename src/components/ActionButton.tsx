"use client";

import { useState } from "react";
import { useApi } from "@/components/admin/useApi";
import { Modal, ErrorBox, primaryBtn, ghostBtn, dangerBtn } from "@/components/admin/ui";

// Tombol aksi dengan jendela konfirmasi (check-in, check-out, batal, buat invoice)
export default function ActionButton({
  label,
  title,
  message,
  url,
  method = "PATCH",
  body,
  confirmLabel,
  danger = false,
  disabled = false,
  disabledReason,
  small = false,
}: {
  label: string;
  title: string;
  message: string;
  url: string;
  method?: "POST" | "PATCH" | "DELETE";
  body?: unknown;
  confirmLabel?: string;
  danger?: boolean;
  disabled?: boolean;
  disabledReason?: string;
  small?: boolean;
}) {
  const { send, loading, error, setError } = useApi();
  const [open, setOpen] = useState(false);

  const btnClass = danger ? ghostBtn : primaryBtn;
  const sizeClass = small ? " !px-3 !py-1.5 !text-xs" : "";

  return (
    <>
      <button
        className={`${btnClass}${sizeClass} disabled:cursor-not-allowed disabled:opacity-50`}
        disabled={disabled}
        title={disabled ? disabledReason : undefined}
        onClick={() => {
          setError("");
          setOpen(true);
        }}
      >
        {label}
      </button>

      {open && (
        <Modal title={title} onClose={() => setOpen(false)}>
          <div className="space-y-4">
            <p className="text-sm">{message}</p>
            <ErrorBox message={error} />
            <div className="flex justify-end gap-2">
              <button className={ghostBtn} onClick={() => setOpen(false)}>
                Batal
              </button>
              <button
                className={danger ? dangerBtn : primaryBtn}
                disabled={loading}
                onClick={async () => {
                  if (await send(url, method, body)) setOpen(false);
                }}
              >
                {loading ? "Memproses..." : (confirmLabel ?? label)}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
