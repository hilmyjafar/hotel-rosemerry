import { METHOD_LABEL, type PaymentMethod, type PaymentType } from "./labels";

type PayLike = {
  method: PaymentMethod;
  bankName: string;
  referenceNo: string;
  type: PaymentType;
  amount: number;
};

// "Cash" atau "Transfer · BCA · 123456"
export function methodDetail(p: Pick<PayLike, "method" | "bankName" | "referenceNo">): string {
  if (p.method === "cash") return METHOD_LABEL.cash;
  return ["Transfer", p.bankName, p.referenceNo].filter(Boolean).join(" · ");
}

// Pengembalian dana dihitung negatif
export function signedAmount(p: Pick<PayLike, "type" | "amount">): number {
  return p.type === "refund" ? -p.amount : p.amount;
}
