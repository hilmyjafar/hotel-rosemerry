import type { RoomState } from "@/lib/reception";

export const STATE_LABEL: Record<RoomState, string> = {
  available: "Tersedia",
  booked: "Dipesan",
  occupied: "Terisi",
  maintenance: "Perawatan",
};

const STATE_CLASS: Record<RoomState, string> = {
  available: "bg-[var(--forest)]/10 text-[var(--forest)]",
  booked: "bg-[var(--gold)]/25 text-[#6b5320]",
  occupied: "bg-[var(--forest)] text-white",
  maintenance: "bg-black/10 text-black/70",
};

export default function StatusBadge({ state }: { state: RoomState }) {
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATE_CLASS[state]}`}>
      {STATE_LABEL[state]}
    </span>
  );
}
