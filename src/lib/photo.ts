// Alamat gambar foto tipe kamar. Parameter v (waktu ubah) membuat browser memuat ulang
// otomatis kalau fotonya diganti.
export function roomTypePhotoUrl(id: number, hasPhoto: unknown, version: unknown): string {
  return hasPhoto ? `/api/photos/room-type/${id}?v=${Number(version) || 0}` : "";
}
