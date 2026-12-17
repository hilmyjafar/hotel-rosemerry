export type ReservationStatus = "booked" | "checked_in" | "checked_out" | "cancelled";

export const RESERVATION_LABEL: Record<ReservationStatus, string> = {
  booked: "Dipesan",
  checked_in: "Menginap",
  checked_out: "Selesai",
  cancelled: "Dibatalkan",
};

export const METHOD_LABEL = { cash: "Cash", transfer: "Transfer" } as const;
export type PaymentMethod = keyof typeof METHOD_LABEL;

export const RESERVATION_STATUSES: ReservationStatus[] = [
  "booked",
  "checked_in",
  "checked_out",
  "cancelled",
];

export function parseStatus(v: string | undefined): ReservationStatus | "" {
  return RESERVATION_STATUSES.includes(v as ReservationStatus) ? (v as ReservationStatus) : "";
}

export type PaymentType = "deposit" | "installment" | "settlement" | "refund";

export const PAYMENT_TYPE_LABEL: Record<PaymentType, string> = {
  deposit: "Uang muka",
  installment: "Cicilan",
  settlement: "Pelunasan",
  refund: "Pengembalian dana",
};

export const BANK_OPTIONS = [
  "BCA",
  "Mandiri",
  "BNI",
  "BRI",
  "BSI",
  "CIMB Niaga",
  "Permata",
  "Danamon",
  "Jago",
  "SeaBank",
];
