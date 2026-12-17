"use client";

import { useState } from "react";
import { primaryBtn } from "@/components/admin/ui";
import ActionButton from "@/components/ActionButton";
import PaymentModal from "./PaymentModal";

// Lunas -> konfirmasi check-out biasa. Belum lunas -> bayar sisa lalu check-out.
export default function CheckoutButton({
  reservationId,
  guestName,
  remaining,
  small = false,
}: {
  reservationId: number;
  guestName: string;
  remaining: number;
  small?: boolean;
}) {
  const [open, setOpen] = useState(false);

  if (remaining <= 0) {
    return (
      <ActionButton
        small={small}
        label="Check-out"
        title="Check-out Tamu"
        message={`Check-out ${guestName}? Tagihan sudah lunas. Jam keluar dicatat otomatis dan invoice terbit otomatis.`}
        url={`/api/resepsionis/reservations/${reservationId}`}
        body={{ action: "check-out" }}
      />
    );
  }

  return (
    <>
      <button
        className={`${primaryBtn}${small ? " !px-3 !py-1.5 !text-xs" : ""}`}
        onClick={() => setOpen(true)}
      >
        Bayar &amp; Check-out
      </button>
      {open && (
        <PaymentModal
          reservationId={reservationId}
          guestName={guestName}
          remaining={remaining}
          mode="checkout"
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
