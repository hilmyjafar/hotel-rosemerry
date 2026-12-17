import "server-only";
import type { RowDataPacket } from "mysql2";
import { pool } from "@/lib/db";
import { todayJakarta, addDays } from "@/lib/date";

// Pendapatan bersih = pembayaran dikurangi pengembalian dana
const NET = "CASE WHEN payment_type = 'refund' THEN -amount ELSE amount END";

// Batas bulan berjalan menurut tanggal WIB: [awal bulan ini, awal bulan depan)
function monthRange(today: string) {
  const [y, m] = today.split("-").map(Number);
  const start = `${y}-${String(m).padStart(2, "0")}-01`;
  const next = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, "0")}-01`;
  return { start, next };
}

export async function getManagerOverview() {
  const today = todayJakarta();
  const month = today.slice(0, 7);
  const { start, next } = monthRange(today);
  const since7 = addDays(today, -6);

  const [[revenueRows], [reservationRows], [roomRows], [guestRows], [recentRows], [trendRows]] =
    await Promise.all([
      pool.execute<RowDataPacket[]>(
        `SELECT COALESCE(SUM(${NET}), 0) AS total
         FROM payments WHERE paid_at >= ? AND paid_at < ?`,
        [start, next]
      ),
      pool.execute<RowDataPacket[]>(
        `SELECT COUNT(*) AS total,
                SUM(status = 'booked') AS booked,
                SUM(status = 'checked_in') AS checked_in,
                SUM(status = 'checked_out') AS checked_out,
                SUM(status = 'cancelled') AS cancelled
         FROM reservations WHERE created_at >= ? AND created_at < ?`,
        [start, next]
      ),
      pool.execute<RowDataPacket[]>(
        `SELECT COUNT(*) AS total,
                SUM(r.operational_status = 'maintenance') AS maintenance,
                SUM(r.operational_status = 'available' AND EXISTS (
                  SELECT 1 FROM reservations x
                  WHERE x.room_id = r.id AND x.status = 'checked_in'
                    AND x.check_in <= ?)) AS occupied
         FROM rooms r`,
        [today]
      ),
      pool.execute<RowDataPacket[]>(
        `SELECT COUNT(DISTINCT guest_id) AS total
         FROM reservations WHERE created_at >= ? AND created_at < ?`,
        [start, next]
      ),
      pool.execute<RowDataPacket[]>(
        `SELECT p.id, p.amount, p.payment_method, p.payment_type,
                DATE_FORMAT(p.paid_at, '%Y-%m-%d %H:%i:%s') AS paid_at,
                p.receipt_number, g.full_name AS guest_name, r.reservation_code
         FROM payments p
         JOIN reservations r ON r.id = p.reservation_id
         JOIN guests g ON g.id = r.guest_id
         ORDER BY p.paid_at DESC, p.id DESC LIMIT 6`
      ),
      // GROUP BY memakai ekspresi yang sama dengan SELECT (wajib di MySQL 8 / ONLY_FULL_GROUP_BY)
      pool.execute<RowDataPacket[]>(
        `SELECT DATE_FORMAT(paid_at, '%Y-%m-%d') AS day, SUM(${NET}) AS total
         FROM payments WHERE paid_at >= ?
         GROUP BY DATE_FORMAT(paid_at, '%Y-%m-%d') ORDER BY day`,
        [since7]
      ),
    ]);

  const rooms = roomRows[0] ?? {};
  const totalRooms = Number(rooms.total ?? 0);
  const occupied = Number(rooms.occupied ?? 0);
  const maintenance = Number(rooms.maintenance ?? 0);
  const available = Math.max(0, totalRooms - occupied - maintenance);

  return {
    today,
    month,
    revenue: Number(revenueRows[0]?.total ?? 0),
    reservations: reservationRows[0] ?? {},
    guests: Number(guestRows[0]?.total ?? 0),
    rooms: { total: totalRooms, occupied, maintenance, available },
    recent: recentRows,
    trend: trendRows,
  };
}

export async function getRevenueReport() {
  const since30 = addDays(todayJakarta(), -29);

  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT DATE_FORMAT(paid_at, '%Y-%m-%d') AS day, COUNT(*) AS transactions, SUM(${NET}) AS total
     FROM payments WHERE paid_at >= ?
     GROUP BY DATE_FORMAT(paid_at, '%Y-%m-%d') ORDER BY day DESC`,
    [since30]
  );
  const [methodRows] = await pool.execute<RowDataPacket[]>(
    `SELECT payment_method, COUNT(*) AS transactions, SUM(${NET}) AS total
     FROM payments WHERE paid_at >= ? GROUP BY payment_method`,
    [since30]
  );
  return { rows, methods: methodRows };
}

export async function getReservationReport() {
  const since30 = addDays(todayJakarta(), -29);

  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT status, COUNT(*) AS total, COALESCE(SUM(total_price), 0) AS value
     FROM reservations WHERE created_at >= ? GROUP BY status`,
    [since30]
  );
  const [recent] = await pool.execute<RowDataPacket[]>(
    `SELECT r.reservation_code,
            DATE_FORMAT(r.check_in, '%Y-%m-%d') AS check_in,
            DATE_FORMAT(r.check_out, '%Y-%m-%d') AS check_out,
            r.status, r.total_price, g.full_name AS guest_name, rm.room_number
     FROM reservations r
     JOIN guests g ON g.id = r.guest_id
     JOIN rooms rm ON rm.id = r.room_id
     ORDER BY r.created_at DESC LIMIT 30`
  );
  return { rows, recent };
}

export async function getOccupancyReport() {
  const today = todayJakarta();
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT rm.room_number, rt.type_name, rm.operational_status,
            r.status AS reservation_status, g.full_name AS guest_name,
            DATE_FORMAT(r.check_out, '%Y-%m-%d') AS check_out
     FROM rooms rm
     JOIN room_types rt ON rt.id = rm.room_type_id
     LEFT JOIN reservations r ON r.room_id = rm.id AND (
         r.status = 'checked_in' AND r.check_in <= ?
         OR r.status = 'booked' AND r.check_in <= ? AND r.check_out > ?)
     LEFT JOIN guests g ON g.id = r.guest_id
     ORDER BY LENGTH(rm.room_number), rm.room_number, (r.status = 'checked_in') DESC`,
    [today, today, today]
  );
  // satu baris per kamar (yang sedang menginap diutamakan)
  const seen = new Set<string>();
  return rows.filter((x) => {
    if (seen.has(x.room_number)) return false;
    seen.add(x.room_number);
    return true;
  });
}

export async function getGuestReport() {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT g.id, g.full_name, g.phone, g.email,
            COUNT(r.id) AS stays,
            COALESCE(SUM(r.total_price), 0) AS booking_value,
            DATE_FORMAT(MAX(r.check_out), '%Y-%m-%d') AS last_checkout
     FROM guests g
     LEFT JOIN reservations r ON r.guest_id = g.id AND r.status <> 'cancelled'
     GROUP BY g.id, g.full_name, g.phone, g.email
     ORDER BY stays DESC, g.full_name LIMIT 100`
  );
  return rows;
}

export async function getTransactionReport() {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT p.id, p.amount, p.payment_method, p.payment_type,
            DATE_FORMAT(p.paid_at, '%Y-%m-%d %H:%i:%s') AS paid_at,
            p.receipt_number, p.bank_name, p.reference_no,
            g.full_name AS guest_name, r.reservation_code, rm.room_number,
            u.full_name AS received_by
     FROM payments p
     JOIN reservations r ON r.id = p.reservation_id
     JOIN guests g ON g.id = r.guest_id
     JOIN rooms rm ON rm.id = r.room_id
     JOIN users u ON u.id = p.received_by
     ORDER BY p.paid_at DESC, p.id DESC LIMIT 100`
  );
  return rows;
}
