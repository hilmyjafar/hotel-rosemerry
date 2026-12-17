import { RESERVATION_LABEL, type ReservationStatus } from "@/lib/labels";

const CLS: Record<ReservationStatus, string> = {
  booked: "bg-[var(--gold)]/25 text-[#6b5320]",
  checked_in: "bg-[var(--forest)] text-white",
  checked_out: "bg-[var(--forest)]/10 text-[var(--forest)]",
  cancelled: "bg-black/10 text-black/60",
};

export default function ReservationBadge({ status }: { status: ReservationStatus }) {
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${CLS[status]}`}>
      {RESERVATION_LABEL[status]}
    </span>
  );
}
