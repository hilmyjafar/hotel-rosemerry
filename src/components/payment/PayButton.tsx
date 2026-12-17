"use client";

import { useState } from "react";
import { primaryBtn, ghostBtn } from "@/components/admin/ui";
import PaymentModal from "./PaymentModal";

export default function PayButton({
  reservationId,
  guestName,
  remaining,
  variant = "ghost",
  small = false,
  label = "Bayar",
}: {
  reservationId: number;
  guestName: string;
  remaining: number;
  variant?: "primary" | "ghost";
  small?: boolean;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const base = variant === "primary" ? primaryBtn : ghostBtn;

  return (
    <>
      <button
        className={`${base}${small ? " !px-3 !py-1.5 !text-xs" : ""}`}
        onClick={() => setOpen(true)}
      >
        {label}
      </button>
      {open && (
        <PaymentModal
          reservationId={reservationId}
          guestName={guestName}
          remaining={remaining}
          mode="pay"
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
