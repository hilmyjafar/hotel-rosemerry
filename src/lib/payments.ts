import "server-only";
import { randomUUID } from "node:crypto";
import type { PoolConnection } from "mysql2/promise";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { nowJakartaSql } from "./date";
import { METHOD_LABEL, type PaymentMethod, type PaymentType } from "./labels";

export type PaymentInput = {
  amount: number;
  method: PaymentMethod;
  bankName: string | null;
  referenceNo: string | null;
  cashReceived: number | null;
};

type Parsed = { ok: true; value: PaymentInput } | { ok: false; error: string };

const bad = (error: string): Parsed => ({ ok: false, error });

// Validasi data pembayaran dari klien.
// refund: true  -> tidak butuh uang diterima (pengembalian dana)
// amount        -> paksa jumlah tertentu (misal saat refund penuh)
export function parsePaymentInput(
  raw: unknown,
  opts: { refund?: boolean; amount?: number } = {}
): Parsed {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return bad("Data pembayaran tidak lengkap.");
  }
  const r = raw as Record<string, unknown>;

  const amount = opts.amount ?? r.amount;
  if (typeof amount !== "number" || !Number.isInteger(amount) || amount < 1 || amount > 1_000_000_000) {
    return bad("Jumlah pembayaran harus angka bulat minimal Rp1.");
  }

  if (typeof r.method !== "string" || !Object.prototype.hasOwnProperty.call(METHOD_LABEL, r.method)) {
    return bad("Pilih metode pembayaran.");
  }
  const method = r.method as PaymentMethod;

  let bankName: string | null = null;
  let referenceNo: string | null = null;
  let cashReceived: number | null = null;

  if (method === "transfer") {
    const bank = typeof r.bankName === "string" ? r.bankName.trim() : "";
    if (bank.length < 2 || bank.length > 50) return bad("Nama bank wajib diisi.");
    bankName = bank;

    if (r.referenceNo !== undefined && r.referenceNo !== null && r.referenceNo !== "") {
      if (typeof r.referenceNo !== "string" || r.referenceNo.trim().length > 60) {
        return bad("Nomor referensi maksimal 60 karakter.");
      }
      referenceNo = r.referenceNo.trim();
    }
  } else if (!opts.refund) {
    const cr = r.cashReceived;
    if (typeof cr !== "number" || !Number.isInteger(cr) || cr < amount || cr > 9_000_000_000) {
      return bad("Uang yang diterima kurang dari jumlah pembayaran.");
    }
    cashReceived = cr;
  }

  return { ok: true, value: { amount, method, bankName, referenceNo, cashReceived } };
}

// Jenis pembayaran ditentukan sistem, bukan dipilih manual
export function choosePaymentType(
  reservationStatus: string,
  amount: number,
  remaining: number
): PaymentType {
  if (amount === remaining) return "settlement";
  if (reservationStatus === "booked") return "deposit";
  return "installment";
}

// Total dibayar bersih (pembayaran dikurangi pengembalian dana)
export async function getNetPaid(conn: PoolConnection, reservationId: number): Promise<number> {
  const [rows] = await conn.execute<RowDataPacket[]>(
    `SELECT COALESCE(SUM(CASE WHEN payment_type = 'refund' THEN -amount ELSE amount END), 0) AS paid
     FROM payments WHERE reservation_id = ?`,
    [reservationId]
  );
  return Number(rows[0].paid);
}

export async function insertPayment(
  conn: PoolConnection,
  p: { reservationId: number; type: PaymentType; input: PaymentInput; userId: number }
): Promise<number> {
  const now = nowJakartaSql();
  const [ins] = await conn.execute<ResultSetHeader>(
    `INSERT INTO payments
       (reservation_id, amount, payment_method, payment_type, bank_name, reference_no,
        cash_received, paid_at, received_by, receipt_number)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      p.reservationId,
      p.input.amount,
      p.input.method,
      p.type,
      p.input.bankName,
      p.input.referenceNo,
      p.input.cashReceived,
      now,
      p.userId,
      `TMP-${randomUUID().slice(0, 12)}`,
    ]
  );
  const number = `PAY-${now.slice(0, 10).replace(/-/g, "")}-${String(ins.insertId).padStart(4, "0")}`;
  await conn.execute("UPDATE payments SET receipt_number = ? WHERE id = ?", [number, ins.insertId]);
  return ins.insertId;
}

// Buat invoice kalau belum ada (satu reservasi maksimal satu invoice)
export async function ensureInvoice(
  conn: PoolConnection,
  reservationId: number,
  totalAmount: number,
  userId: number
): Promise<number> {
  const [ex] = await conn.execute<RowDataPacket[]>(
    "SELECT id FROM invoices WHERE reservation_id = ? LIMIT 1",
    [reservationId]
  );
  if (ex[0]) return ex[0].id as number;

  const now = nowJakartaSql();
  const [ins] = await conn.execute<ResultSetHeader>(
    `INSERT INTO invoices (reservation_id, invoice_number, total_amount, issued_at, created_by)
     VALUES (?, ?, ?, ?, ?)`,
    [reservationId, `TMP-${randomUUID().slice(0, 12)}`, totalAmount, now, userId]
  );
  const number = `INV-${now.slice(0, 10).replace(/-/g, "")}-${String(ins.insertId).padStart(4, "0")}`;
  await conn.execute("UPDATE invoices SET invoice_number = ? WHERE id = ?", [number, ins.insertId]);
  return ins.insertId;
}
