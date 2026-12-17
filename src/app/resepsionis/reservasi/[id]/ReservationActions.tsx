"use client";

import Link from "next/link";
import { primaryBtn } from "@/components/admin/ui";
import ActionButton from "@/components/ActionButton";
import PayButton from "@/components/payment/PayButton";
import CheckoutButton from "@/components/payment/CheckoutButton";
import CancelReservationButton from "@/components/payment/CancelReservationButton";

type Status = "booked" | "checked_in" | "checked_out" | "cancelled";

export default function ReservationActions({
  id,
  status,
  guestName,
  canCheckIn,
  checkInDate,
  remaining,
  paid,
  invoiceId,
}: {
  id: number;
  status: Status;
  guestName: string;
  canCheckIn: boolean;
  checkInDate: string;
  remaining: number;
  paid: number;
  invoiceId: number | null;
}) {
  const url = `/api/resepsionis/reservations/${id}`;

  return (
    <div className="flex flex-wrap gap-2">
      {status === "booked" && (
        <ActionButton
          label="Check-in"
          title="Check-in Tamu"
          message={`Check-in ${guestName} sekarang? Jam masuk akan dicatat otomatis.`}
          url={url}
          body={{ action: "check-in" }}
          disabled={!canCheckIn}
          disabledReason={`Belum tanggal check-in (${checkInDate})`}
        />
      )}

      {status === "checked_in" && (
        <CheckoutButton reservationId={id} guestName={guestName} remaining={remaining} />
      )}

      {(status === "booked" || status === "checked_in") && remaining > 0 && (
        <PayButton
          reservationId={id}
          guestName={guestName}
          remaining={remaining}
          label="Catat Pembayaran"
        />
      )}

      {status === "booked" && (
        <CancelReservationButton reservationId={id} guestName={guestName} paid={paid} />
      )}

      {invoiceId && (
        <Link href={`/resepsionis/invoice/${invoiceId}`} className={primaryBtn}>
          Lihat Invoice
        </Link>
      )}

      {status === "checked_out" && !invoiceId && (
        <ActionButton
          label="Buat Invoice"
          title="Buat Invoice"
          message="Reservasi ini belum punya invoice. Buat sekarang?"
          url={`/api/resepsionis/reservations/${id}/invoice`}
          method="POST"
        />
      )}
    </div>
  );
}
