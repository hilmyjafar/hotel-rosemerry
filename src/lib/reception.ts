import "server-only";
import type { RowDataPacket } from "mysql2";
import { pool } from "./db";
import { PAGE_SIZE, likeTerm, pageInfo } from "./paging";
import { todayJakarta } from "./date";
import { roomTypePhotoUrl } from "./photo";
import { getHotelSettings, type HotelSettings } from "./catalog";
import type { ReservationStatus, PaymentMethod, PaymentType } from "./labels";

// ---------- Tamu ----------
export type GuestRow = {
  id: number;
  fullName: string;
  phone: string;
  email: string;
  address: string;
  stays: number;
  lastStay: string | null;
};

export async function listGuests(q: string, requestedPage: number) {
  const where = q ? "WHERE g.full_name LIKE ? OR g.phone LIKE ? OR g.email LIKE ?" : "";
  const params = q ? [likeTerm(q), likeTerm(q), likeTerm(q)] : [];

  const [c] = await pool.query<RowDataPacket[]>(
    `SELECT COUNT(*) AS total FROM guests g ${where}`,
    params
  );
  const total = Number(c[0].total);
  const { page, totalPages, offset } = pageInfo(total, requestedPage);

  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT g.id, g.full_name, g.phone, g.email, g.address,
            (SELECT COUNT(*) FROM reservations x
              WHERE x.guest_id = g.id AND x.status <> 'cancelled') AS stays,
            (SELECT DATE_FORMAT(MAX(x.check_in), '%Y-%m-%d') FROM reservations x
              WHERE x.guest_id = g.id AND x.status IN ('checked_in', 'checked_out')) AS last_stay
     FROM guests g ${where} ORDER BY g.full_name LIMIT ? OFFSET ?`,
    [...params, PAGE_SIZE, offset]
  );

  const items: GuestRow[] = rows.map((r) => ({
    id: r.id,
    fullName: r.full_name,
    phone: r.phone,
    email: r.email ?? "",
    address: r.address ?? "",
    stays: Number(r.stays),
    lastStay: r.last_stay ?? null,
  }));
  return { items, total, page, totalPages };
}

// ---------- Status kamar ----------
export type RoomState = "available" | "booked" | "occupied" | "maintenance";

export type BoardRoom = {
  id: number;
  roomNumber: string;
  typeId: number;
  typeName: string;
  price: number;
  capacity: number;
  bedType: string;
  photoUrl: string;
  facilities: string[];
  state: RoomState;
  guestName: string | null;
  checkIn: string | null;
  checkOut: string | null;
};

// Status kamar pada tanggal tertentu:
// kondisi fisik ada di tabel rooms, terisi/dipesan dihitung dari data reservasi.
export async function getRoomBoard(date: string): Promise<BoardRoom[]> {
  const [rooms] = await pool.query<RowDataPacket[]>(
    `SELECT r.id, r.room_number, r.operational_status,
            t.id AS type_id, t.type_name, t.price_per_night, t.capacity,
            t.bed_type,
            (t.photo_data IS NOT NULL) AS has_photo,
            UNIX_TIMESTAMP(t.photo_updated_at) AS photo_v
     FROM rooms r JOIN room_types t ON t.id = r.room_type_id
     ORDER BY LENGTH(r.room_number), r.room_number`
  );

  const [facRows] = await pool.query<RowDataPacket[]>(
    `SELECT rtf.room_type_id, f.name
     FROM room_type_facilities rtf JOIN facilities f ON f.id = rtf.facility_id
     ORDER BY f.name`
  );
  const facMap = new Map<number, string[]>();
  for (const f of facRows) {
    const list = facMap.get(f.room_type_id) ?? [];
    list.push(f.name);
    facMap.set(f.room_type_id, list);
  }

  const [active] = await pool.query<RowDataPacket[]>(
    `SELECT rs.room_id, rs.status,
            DATE_FORMAT(rs.check_in, '%Y-%m-%d') AS ci,
            DATE_FORMAT(rs.check_out, '%Y-%m-%d') AS co,
            g.full_name
     FROM reservations rs JOIN guests g ON g.id = rs.guest_id
     WHERE rs.status IN ('booked', 'checked_in')
       AND rs.check_in <= ?
       AND (rs.check_out > ? OR (rs.status = 'checked_in' AND ? = ?))`,
    [date, date, date, todayJakarta()]
  );
  const resMap = new Map<number, RowDataPacket>();
  for (const a of active) {
    const existing = resMap.get(a.room_id);
    // kalau ada dua, yang sedang menginap diutamakan
    if (!existing || a.status === "checked_in") resMap.set(a.room_id, a);
  }

  return rooms.map((r) => {
    const res = resMap.get(r.id);
    let state: RoomState = "available";
    if (res?.status === "checked_in") state = "occupied";
    else if (r.operational_status === "maintenance") state = "maintenance";
    else if (res?.status === "booked") state = "booked";

    return {
      id: r.id,
      roomNumber: r.room_number,
      typeId: r.type_id,
      typeName: r.type_name,
      price: Number(r.price_per_night),
      capacity: Number(r.capacity),
      bedType: r.bed_type ?? "",
      photoUrl: roomTypePhotoUrl(r.type_id, r.has_photo, r.photo_v),
      facilities: facMap.get(r.type_id) ?? [],
      state,
      guestName: res ? res.full_name : null,
      checkIn: res ? res.ci : null,
      checkOut: res ? res.co : null,
    };
  });
}

// ---------- Dashboard resepsionis ----------
export type MovementRow = {
  id: number;
  guestName: string;
  roomNumber: string;
  scheduled: string;      // tanggal jadwal check-in / check-out
  done: boolean;          // sudah check-in / check-out
  doneAt: string | null;  // jam aktual (YYYY-MM-DD HH:mm)
  late: boolean;          // jadwalnya sudah lewat tapi belum dilakukan
};

function toMovement(r: RowDataPacket, today: string, doneStatus: string): MovementRow {
  const done = r.status === doneStatus;
  return {
    id: r.id,
    guestName: r.full_name,
    roomNumber: r.room_number,
    scheduled: r.scheduled,
    done,
    doneAt: r.done_at ?? null,
    late: !done && r.scheduled < today,
  };
}

export async function getReceptionDashboard() {
  const today = todayJakarta();
  const board = await getRoomBoard(today);

  const counts = { available: 0, booked: 0, occupied: 0, maintenance: 0 };
  for (const r of board) counts[r.state]++;

  // Check-in hari ini: yang sudah masuk maupun yang masih menunggu, plus yang terlambat
  const [arr] = await pool.query<RowDataPacket[]>(
    `SELECT rs.id, rs.status, g.full_name, r.room_number,
            DATE_FORMAT(rs.check_in, '%Y-%m-%d') AS scheduled,
            DATE_FORMAT(rs.checked_in_at, '%Y-%m-%d %H:%i') AS done_at
     FROM reservations rs
     JOIN guests g ON g.id = rs.guest_id JOIN rooms r ON r.id = rs.room_id
     WHERE (rs.status IN ('booked', 'checked_in', 'checked_out') AND rs.check_in = ?)
        OR (rs.status = 'booked' AND rs.check_in < ?)
     ORDER BY (rs.status = 'booked') DESC, LENGTH(r.room_number), r.room_number LIMIT 20`,
    [today, today]
  );

  // Check-out hari ini: yang sudah keluar maupun yang belum, plus yang menginap melewati jadwal
  const [dep] = await pool.query<RowDataPacket[]>(
    `SELECT rs.id, rs.status, g.full_name, r.room_number,
            DATE_FORMAT(rs.check_out, '%Y-%m-%d') AS scheduled,
            DATE_FORMAT(rs.checked_out_at, '%Y-%m-%d %H:%i') AS done_at
     FROM reservations rs
     JOIN guests g ON g.id = rs.guest_id JOIN rooms r ON r.id = rs.room_id
     WHERE (rs.status IN ('checked_in', 'checked_out') AND rs.check_out = ?)
        OR (rs.status = 'checked_in' AND rs.check_out < ?)
     ORDER BY (rs.status = 'checked_in') DESC, LENGTH(r.room_number), r.room_number LIMIT 20`,
    [today, today]
  );

  return {
    today,
    totalRooms: board.length,
    counts,
    arrivals: arr.map((r) => toMovement(r, today, "checked_in")),
    departures: dep.map((r) => toMovement(r, today, "checked_out")),
  };
}

export async function getGuest(id: number) {
  const [rows] = await pool.query<RowDataPacket[]>(
    "SELECT id, full_name, phone, email, address FROM guests WHERE id = ? LIMIT 1",
    [id]
  );
  const r = rows[0];
  if (!r) return null;
  return {
    id: r.id as number,
    fullName: r.full_name as string,
    phone: r.phone as string,
    email: (r.email ?? "") as string,
    address: (r.address ?? "") as string,
  };
}

// ---------- Reservasi ----------
export type ReservationRow = {
  id: number;
  code: string;
  guestId: number;
  guestName: string;
  guestPhone: string;
  roomId: number;
  roomNumber: string;
  typeName: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  pricePerNight: number;
  total: number;
  status: ReservationStatus;
  notes: string;
  checkedInAt: string | null;
  checkedOutAt: string | null;
  paid: number;
};

const RES_SELECT = `
  SELECT rs.id, rs.reservation_code, rs.guest_id, g.full_name, g.phone,
         rs.room_id, r.room_number, t.type_name,
         DATE_FORMAT(rs.check_in, '%Y-%m-%d') AS ci,
         DATE_FORMAT(rs.check_out, '%Y-%m-%d') AS co,
         rs.nights, rs.price_per_night, rs.total_price, rs.status, rs.notes,
         DATE_FORMAT(rs.checked_in_at, '%Y-%m-%d %H:%i') AS cin_at,
         DATE_FORMAT(rs.checked_out_at, '%Y-%m-%d %H:%i') AS cout_at,
         (SELECT COALESCE(SUM(CASE WHEN p.payment_type = 'refund' THEN -p.amount ELSE p.amount END), 0) FROM payments p WHERE p.reservation_id = rs.id) AS paid
  FROM reservations rs
  JOIN guests g ON g.id = rs.guest_id
  JOIN rooms r ON r.id = rs.room_id
  JOIN room_types t ON t.id = r.room_type_id`;

function mapReservation(r: RowDataPacket): ReservationRow {
  return {
    id: r.id,
    code: r.reservation_code,
    guestId: r.guest_id,
    guestName: r.full_name,
    guestPhone: r.phone,
    roomId: r.room_id,
    roomNumber: r.room_number,
    typeName: r.type_name,
    checkIn: r.ci,
    checkOut: r.co,
    nights: Number(r.nights),
    pricePerNight: Number(r.price_per_night),
    total: Number(r.total_price),
    status: r.status as ReservationStatus,
    notes: r.notes ?? "",
    checkedInAt: r.cin_at ?? null,
    checkedOutAt: r.cout_at ?? null,
    paid: Number(r.paid),
  };
}

export type ReservationQuery = {
  q?: string;
  statuses?: ReservationStatus[];
  from?: string;
  to?: string;
  guestId?: number;
  order?: "asc" | "desc";
  page: number;
};

export async function listReservations(opts: ReservationQuery) {
  const conds: string[] = [];
  const params: unknown[] = [];

  if (opts.statuses?.length) {
    conds.push("rs.status IN (?)");
    params.push(opts.statuses);
  }
  if (opts.q) {
    conds.push("(rs.reservation_code LIKE ? OR g.full_name LIKE ? OR r.room_number LIKE ?)");
    const l = likeTerm(opts.q);
    params.push(l, l, l);
  }
  if (opts.from) {
    conds.push("rs.check_in >= ?");
    params.push(opts.from);
  }
  if (opts.to) {
    conds.push("rs.check_in <= ?");
    params.push(opts.to);
  }
  if (opts.guestId) {
    conds.push("rs.guest_id = ?");
    params.push(opts.guestId);
  }
  const where = conds.length ? `WHERE ${conds.join(" AND ")}` : "";
  const dir = opts.order === "desc" ? "DESC" : "ASC";

  const [c] = await pool.query<RowDataPacket[]>(
    `SELECT COUNT(*) AS total FROM reservations rs
     JOIN guests g ON g.id = rs.guest_id JOIN rooms r ON r.id = rs.room_id ${where}`,
    params
  );
  const total = Number(c[0].total);
  const { page, totalPages, offset } = pageInfo(total, opts.page);

  const [rows] = await pool.query<RowDataPacket[]>(
    `${RES_SELECT} ${where} ORDER BY rs.check_in ${dir}, rs.id ${dir} LIMIT ? OFFSET ?`,
    [...params, PAGE_SIZE, offset]
  );
  return { items: rows.map(mapReservation), total, page, totalPages };
}

// Reservasi berstatus Dipesan yang tanggal check-in-nya hari ini atau sudah lewat
export async function listCheckInsDue(today: string) {
  const [rows] = await pool.query<RowDataPacket[]>(
    `${RES_SELECT} WHERE rs.status = 'booked' AND rs.check_in <= ?
     ORDER BY rs.check_in, LENGTH(r.room_number), r.room_number LIMIT 100`,
    [today]
  );
  return rows.map(mapReservation);
}

// Tamu yang sedang menginap
export async function listInHouse() {
  const [rows] = await pool.query<RowDataPacket[]>(
    `${RES_SELECT} WHERE rs.status = 'checked_in'
     ORDER BY rs.check_out, LENGTH(r.room_number), r.room_number LIMIT 100`
  );
  return rows.map(mapReservation);
}

// Reservasi yang tagihannya belum lunas
export async function listUnpaid(limit = 10) {
  const [rows] = await pool.query<RowDataPacket[]>(
    `${RES_SELECT}
     WHERE rs.status IN ('booked', 'checked_in', 'checked_out')
       AND rs.total_price > (SELECT COALESCE(SUM(CASE WHEN p.payment_type = 'refund' THEN -p.amount ELSE p.amount END), 0) FROM payments p WHERE p.reservation_id = rs.id)
     ORDER BY rs.check_out, rs.id LIMIT ?`,
    [limit]
  );
  return rows.map(mapReservation);
}

export type PaymentRow = {
  id: number;
  amount: number;
  method: PaymentMethod;
  type: PaymentType;
  bankName: string;
  referenceNo: string;
  cashReceived: number | null;
  receiptNumber: string;
  paidAt: string;
  receivedBy: string;
};

export type ReservationDetail = ReservationRow & {
  payments: PaymentRow[];
  invoiceId: number | null;
  invoiceNumber: string | null;
};

export async function getReservation(id: number): Promise<ReservationDetail | null> {
  const [rows] = await pool.query<RowDataPacket[]>(`${RES_SELECT} WHERE rs.id = ? LIMIT 1`, [id]);
  if (!rows[0]) return null;

  const [pay] = await pool.query<RowDataPacket[]>(
    `SELECT p.id, p.amount, p.payment_method, p.payment_type, p.bank_name, p.reference_no,
            p.cash_received, p.receipt_number, u.full_name AS received_by,
            DATE_FORMAT(p.paid_at, '%Y-%m-%d %H:%i') AS paid_at
     FROM payments p JOIN users u ON u.id = p.received_by
     WHERE p.reservation_id = ? ORDER BY p.paid_at, p.id`,
    [id]
  );
  const [inv] = await pool.query<RowDataPacket[]>(
    "SELECT id, invoice_number FROM invoices WHERE reservation_id = ? LIMIT 1",
    [id]
  );

  return {
    ...mapReservation(rows[0]),
    payments: pay.map((p) => ({
      id: p.id,
      amount: Number(p.amount),
      method: p.payment_method as PaymentMethod,
      type: p.payment_type as PaymentType,
      bankName: p.bank_name ?? "",
      referenceNo: p.reference_no ?? "",
      cashReceived: p.cash_received === null ? null : Number(p.cash_received),
      receiptNumber: p.receipt_number,
      paidAt: p.paid_at,
      receivedBy: p.received_by,
    })),
    invoiceId: inv[0]?.id ?? null,
    invoiceNumber: inv[0]?.invoice_number ?? null,
  };
}

export type PaymentListRow = {
  id: number;
  amount: number;
  method: PaymentMethod;
  type: PaymentType;
  bankName: string;
  referenceNo: string;
  receiptNumber: string;
  paidAt: string;
  receivedBy: string;
  reservationId: number;
  code: string;
  guestName: string;
};

export async function listPayments(q: string, requestedPage: number) {
  const where = q
    ? "WHERE rs.reservation_code LIKE ? OR g.full_name LIKE ? OR p.receipt_number LIKE ?"
    : "";
  const params = q ? [likeTerm(q), likeTerm(q), likeTerm(q)] : [];
  const from = `FROM payments p
     JOIN reservations rs ON rs.id = p.reservation_id
     JOIN guests g ON g.id = rs.guest_id
     JOIN users u ON u.id = p.received_by`;

  const [c] = await pool.query<RowDataPacket[]>(`SELECT COUNT(*) AS total ${from} ${where}`, params);
  const total = Number(c[0].total);
  const { page, totalPages, offset } = pageInfo(total, requestedPage);

  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT p.id, p.amount, p.payment_method, p.payment_type, p.bank_name, p.reference_no,
            p.receipt_number, u.full_name AS received_by,
            DATE_FORMAT(p.paid_at, '%Y-%m-%d %H:%i') AS paid_at,
            rs.id AS reservation_id, rs.reservation_code, g.full_name
     ${from} ${where} ORDER BY p.paid_at DESC, p.id DESC LIMIT ? OFFSET ?`,
    [...params, PAGE_SIZE, offset]
  );

  const items: PaymentListRow[] = rows.map((r) => ({
    id: r.id,
    amount: Number(r.amount),
    method: r.payment_method as PaymentMethod,
    type: r.payment_type as PaymentType,
    bankName: r.bank_name ?? "",
    referenceNo: r.reference_no ?? "",
    receiptNumber: r.receipt_number,
    paidAt: r.paid_at,
    receivedBy: r.received_by,
    reservationId: r.reservation_id,
    code: r.reservation_code,
    guestName: r.full_name,
  }));
  return { items, total, page, totalPages };
}

export type InvoiceListRow = {
  id: number;
  number: string;
  issuedAt: string;
  total: number;
  paid: number;
  guestName: string;
  code: string;
  reservationId: number;
};

export async function listInvoices(q: string, requestedPage: number) {
  const where = q ? "WHERE i.invoice_number LIKE ? OR g.full_name LIKE ? OR rs.reservation_code LIKE ?" : "";
  const params = q ? [likeTerm(q), likeTerm(q), likeTerm(q)] : [];
  const from = `FROM invoices i
     JOIN reservations rs ON rs.id = i.reservation_id
     JOIN guests g ON g.id = rs.guest_id`;

  const [c] = await pool.query<RowDataPacket[]>(`SELECT COUNT(*) AS total ${from} ${where}`, params);
  const total = Number(c[0].total);
  const { page, totalPages, offset } = pageInfo(total, requestedPage);

  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT i.id, i.invoice_number, i.total_amount,
            DATE_FORMAT(i.issued_at, '%Y-%m-%d %H:%i') AS issued_at,
            rs.id AS reservation_id, rs.reservation_code, g.full_name,
            (SELECT COALESCE(SUM(CASE WHEN p.payment_type = 'refund' THEN -p.amount ELSE p.amount END), 0) FROM payments p WHERE p.reservation_id = rs.id) AS paid
     ${from} ${where} ORDER BY i.id DESC LIMIT ? OFFSET ?`,
    [...params, PAGE_SIZE, offset]
  );

  const items: InvoiceListRow[] = rows.map((r) => ({
    id: r.id,
    number: r.invoice_number,
    issuedAt: r.issued_at,
    total: Number(r.total_amount),
    paid: Number(r.paid),
    guestName: r.full_name,
    code: r.reservation_code,
    reservationId: r.reservation_id,
  }));
  return { items, total, page, totalPages };
}

export type InvoiceDetail = {
  id: number;
  number: string;
  issuedAt: string;
  total: number;
  reservation: ReservationDetail;
  hotel: HotelSettings;
};

export async function getInvoice(id: number): Promise<InvoiceDetail | null> {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT id, reservation_id, invoice_number, total_amount,
            DATE_FORMAT(issued_at, '%Y-%m-%d %H:%i') AS issued_at
     FROM invoices WHERE id = ? LIMIT 1`,
    [id]
  );
  const r = rows[0];
  if (!r) return null;

  const [reservation, hotel] = await Promise.all([
    getReservation(r.reservation_id),
    getHotelSettings(),
  ]);
  if (!reservation) return null;

  return {
    id: r.id,
    number: r.invoice_number,
    issuedAt: r.issued_at,
    total: Number(r.total_amount),
    reservation,
    hotel,
  };
}


// ---------- Struk pembayaran ----------
export type Receipt = {
  payment: PaymentRow;
  reservation: ReservationDetail;
  hotel: HotelSettings;
  balanceAfter: number; // sisa tagihan setelah pembayaran ini
};

export async function getReceipt(paymentId: number): Promise<Receipt | null> {
  const [rows] = await pool.query<RowDataPacket[]>(
    "SELECT reservation_id FROM payments WHERE id = ? LIMIT 1",
    [paymentId]
  );
  if (!rows[0]) return null;

  const [reservation, hotel] = await Promise.all([
    getReservation(rows[0].reservation_id),
    getHotelSettings(),
  ]);
  if (!reservation) return null;

  const payment = reservation.payments.find((p) => p.id === paymentId);
  if (!payment) return null;

  let net = 0;
  for (const p of reservation.payments) {
    net += p.type === "refund" ? -p.amount : p.amount;
    if (p.id === paymentId) break;
  }
  return { payment, reservation, hotel, balanceAfter: reservation.total - net };
}

// ---------- Rekap penerimaan harian (tutup kasir) ----------
export async function getCashSummary(day: string) {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT payment_method,
            COALESCE(SUM(CASE WHEN payment_type = 'refund' THEN -amount ELSE amount END), 0) AS net,
            COUNT(*) AS n
     FROM payments WHERE DATE(paid_at) = ? GROUP BY payment_method`,
    [day]
  );
  let cash = 0;
  let transfer = 0;
  let count = 0;
  for (const r of rows) {
    if (r.payment_method === "cash") cash = Number(r.net);
    if (r.payment_method === "transfer") transfer = Number(r.net);
    count += Number(r.n);
  }
  return { cash, transfer, total: cash + transfer, count };
}
