import { NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2";
import { pool } from "@/lib/db";
import { apiRequireRole } from "@/lib/api-auth";
import { fail } from "@/lib/api-utils";
import { isValidDate, diffNights } from "@/lib/date";

// Kamar yang bisa dipesan pada rentang tanggal tertentu
export async function GET(req: Request) {
  const auth = await apiRequireRole("resepsionis");
  if (auth.error) return auth.error;

  const sp = new URL(req.url).searchParams;
  const checkIn = sp.get("checkIn");
  const checkOut = sp.get("checkOut");
  if (!isValidDate(checkIn) || !isValidDate(checkOut)) return fail("Tanggal tidak valid.");
  const nights = diffNights(checkIn, checkOut);
  if (nights < 1 || nights > 60) return fail("Rentang tanggal tidak valid.");

  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT r.id, r.room_number, t.type_name, t.price_per_night, t.capacity, t.bed_type
       FROM rooms r JOIN room_types t ON t.id = r.room_type_id
       WHERE r.operational_status = 'available'
         AND NOT EXISTS (
           SELECT 1 FROM reservations rs
           WHERE rs.room_id = r.id AND rs.status IN ('booked', 'checked_in')
             AND rs.check_in < ? AND rs.check_out > ?
         )
       ORDER BY t.price_per_night, LENGTH(r.room_number), r.room_number`,
      [checkOut, checkIn]
    );
    return NextResponse.json({
      rooms: rows.map((r) => ({
        id: r.id,
        roomNumber: r.room_number,
        typeName: r.type_name,
        price: Number(r.price_per_night),
        capacity: Number(r.capacity),
        bedType: r.bed_type ?? "",
      })),
    });
  } catch (e) {
    console.error("[ROOMS AVAILABLE]", e);
    return fail("Terjadi kesalahan di server.", 500);
  }
}
