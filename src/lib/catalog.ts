import "server-only";
import type { RowDataPacket } from "mysql2";
import type { PoolConnection } from "mysql2/promise";
import { pool } from "./db";
import { PAGE_SIZE, likeTerm, pageInfo } from "./paging";
import { roomTypePhotoUrl } from "./photo";

export type Option = { id: number; name: string };
export type FacilityRow = { id: number; name: string; usedBy: number };
export type RoomTypeRow = {
  id: number;
  typeName: string;
  pricePerNight: number;
  description: string;
  capacity: number;
  bedType: string;
  photoUrl: string; // "" kalau belum ada foto
  roomCount: number;
  facilities: Option[];
};
export type RoomTypeOption = { id: number; name: string; price: number };
export type RoomRow = {
  id: number;
  roomNumber: string;
  roomTypeId: number;
  typeName: string;
  pricePerNight: number;
  status: "available" | "maintenance";
};
export type HotelSettings = {
  hotelName: string;
  address: string;
  phone: string;
  email: string;
  invoiceNote: string;
  checkInTime: string;
  checkOutTime: string;
};

// ---------- Fasilitas ----------
export async function listFacilities(q: string, requestedPage: number) {
  const where = q ? "WHERE f.name LIKE ?" : "";
  const params = q ? [likeTerm(q)] : [];

  const [c] = await pool.query<RowDataPacket[]>(
    `SELECT COUNT(*) AS total FROM facilities f ${where}`,
    params
  );
  const total = Number(c[0].total);
  const { page, totalPages, offset } = pageInfo(total, requestedPage);

  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT f.id, f.name,
            (SELECT COUNT(*) FROM room_type_facilities x WHERE x.facility_id = f.id) AS used_by
     FROM facilities f ${where} ORDER BY f.name LIMIT ? OFFSET ?`,
    [...params, PAGE_SIZE, offset]
  );

  const items: FacilityRow[] = rows.map((r) => ({
    id: r.id,
    name: r.name,
    usedBy: Number(r.used_by),
  }));
  return { items, total, page, totalPages };
}

export async function getFacilityOptions(): Promise<Option[]> {
  const [rows] = await pool.query<RowDataPacket[]>(
    "SELECT id, name FROM facilities ORDER BY name"
  );
  return rows.map((r) => ({ id: r.id, name: r.name }));
}

// ---------- Tipe kamar ----------
export async function listRoomTypes(q: string, requestedPage: number) {
  const where = q ? "WHERE t.type_name LIKE ?" : "";
  const params = q ? [likeTerm(q)] : [];

  const [c] = await pool.query<RowDataPacket[]>(
    `SELECT COUNT(*) AS total FROM room_types t ${where}`,
    params
  );
  const total = Number(c[0].total);
  const { page, totalPages, offset } = pageInfo(total, requestedPage);

  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT t.id, t.type_name, t.price_per_night, t.description,
            t.capacity, t.bed_type,
            (t.photo_data IS NOT NULL) AS has_photo,
            UNIX_TIMESTAMP(t.photo_updated_at) AS photo_v,
            (SELECT COUNT(*) FROM rooms r WHERE r.room_type_id = t.id) AS room_count
     FROM room_types t ${where} ORDER BY t.price_per_night, t.type_name LIMIT ? OFFSET ?`,
    [...params, PAGE_SIZE, offset]
  );

  const facMap = new Map<number, Option[]>();
  const ids = rows.map((r) => r.id as number);
  if (ids.length) {
    const [fr] = await pool.query<RowDataPacket[]>(
      `SELECT rtf.room_type_id, f.id, f.name
       FROM room_type_facilities rtf
       JOIN facilities f ON f.id = rtf.facility_id
       WHERE rtf.room_type_id IN (?) ORDER BY f.name`,
      [ids]
    );
    for (const r of fr) {
      const list = facMap.get(r.room_type_id) ?? [];
      list.push({ id: r.id, name: r.name });
      facMap.set(r.room_type_id, list);
    }
  }

  const items: RoomTypeRow[] = rows.map((r) => ({
    id: r.id,
    typeName: r.type_name,
    pricePerNight: Number(r.price_per_night),
    description: r.description ?? "",
    capacity: Number(r.capacity),
    bedType: r.bed_type ?? "",
    photoUrl: roomTypePhotoUrl(r.id, r.has_photo, r.photo_v),
    roomCount: Number(r.room_count),
    facilities: facMap.get(r.id) ?? [],
  }));
  return { items, total, page, totalPages };
}

export async function getRoomTypeOptions(): Promise<RoomTypeOption[]> {
  const [rows] = await pool.query<RowDataPacket[]>(
    "SELECT id, type_name, price_per_night FROM room_types ORDER BY price_per_night, type_name"
  );
  return rows.map((r) => ({
    id: r.id,
    name: r.type_name,
    price: Number(r.price_per_night),
  }));
}

// Ganti seluruh fasilitas sebuah tipe kamar (dipanggil di dalam transaksi)
export async function replaceRoomTypeFacilities(
  conn: PoolConnection,
  roomTypeId: number,
  facilityIds: number[]
) {
  await conn.execute("DELETE FROM room_type_facilities WHERE room_type_id = ?", [roomTypeId]);
  if (facilityIds.length) {
    await conn.query(
      "INSERT INTO room_type_facilities (room_type_id, facility_id) VALUES ?",
      [facilityIds.map((fid) => [roomTypeId, fid])]
    );
  }
}

// ---------- Kamar ----------
export async function listRooms(q: string, requestedPage: number) {
  const where = q ? "WHERE r.room_number LIKE ? OR t.type_name LIKE ?" : "";
  const params = q ? [likeTerm(q), likeTerm(q)] : [];

  const [c] = await pool.query<RowDataPacket[]>(
    `SELECT COUNT(*) AS total FROM rooms r JOIN room_types t ON t.id = r.room_type_id ${where}`,
    params
  );
  const total = Number(c[0].total);
  const { page, totalPages, offset } = pageInfo(total, requestedPage);

  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT r.id, r.room_number, r.room_type_id, r.operational_status,
            t.type_name, t.price_per_night
     FROM rooms r JOIN room_types t ON t.id = r.room_type_id ${where}
     ORDER BY LENGTH(r.room_number), r.room_number LIMIT ? OFFSET ?`,
    [...params, PAGE_SIZE, offset]
  );

  const items: RoomRow[] = rows.map((r) => ({
    id: r.id,
    roomNumber: r.room_number,
    roomTypeId: r.room_type_id,
    typeName: r.type_name,
    pricePerNight: Number(r.price_per_night),
    status: r.operational_status,
  }));
  return { items, total, page, totalPages };
}

// ---------- Pengaturan hotel ----------
export async function getHotelSettings(): Promise<HotelSettings> {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT hotel_name, address, phone, email, invoice_note,
            TIME_FORMAT(checkin_time, '%H:%i') AS checkin_time,
            TIME_FORMAT(checkout_time, '%H:%i') AS checkout_time
     FROM hotel_settings WHERE id = 1 LIMIT 1`
  );
  const r = rows[0];
  return {
    hotelName: r?.hotel_name ?? "",
    address: r?.address ?? "",
    phone: r?.phone ?? "",
    email: r?.email ?? "",
    invoiceNote: r?.invoice_note ?? "",
    checkInTime: r?.checkin_time ?? "14:00",
    checkOutTime: r?.checkout_time ?? "12:00",
  };
}
