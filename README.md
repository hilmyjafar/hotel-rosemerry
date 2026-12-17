# Hotel Rosemerry

Sistem operasional hotel berbasis Next.js, MySQL, dan Cloudinary untuk penyimpanan foto.

## Menjalankan secara lokal

1. Install dependency: `npm ci`.
2. Salin `.env.example` menjadi `.env.local`, lalu isi konfigurasi lokal.
3. Siapkan database MySQL `hotel_management` beserta skema dasar. File di `database/` adalah migrasi tambahan; jalankan hanya pada skema yang sesuai dan ikuti catatan di masing-masing file.
4. Jalankan `npm run dev`.

Untuk membuat akun admin awal, isi kredensial database serta `ADMIN_USERNAME` dan `ADMIN_PASSWORD` di `.env.local`, lalu jalankan:

```bash
npx tsx scripts/seed-admin.ts
```

Untuk TiDB Cloud, gunakan `DB_PORT=4000` dan `DB_SSL=true`. `DB_SSL` boleh `false` untuk MySQL Laragon lokal. Password admin minimal 12 karakter; skrip tidak menyediakan password bawaan. Setelah akun berhasil dibuat, gunakan username dan password itu di halaman login.

## Deploy ke Vercel

1. Hubungkan repository GitHub ke Vercel dan pilih folder proyek ini sebagai root.
2. Tambahkan environment variables dari `.env.example` di **Project Settings → Environment Variables**. Jangan masukkan `ADMIN_USERNAME` atau `ADMIN_PASSWORD` di Vercel kecuali memang menjalankan skrip seed secara sengaja.
3. Pastikan MySQL memakai host yang dapat diakses dari Vercel. `localhost` atau server Laragon di laptop tidak dapat digunakan oleh deployment. Koneksi production menggunakan TLS; TiDB Cloud Starter mendukung koneksi TLS dengan sertifikat CA bawaan Node.js.
4. Buat nilai acak untuk `SESSION_SECRET` dengan panjang minimal 32 karakter. Simpan semua kredensial hanya di pengaturan environment Vercel, jangan di GitHub atau chat.
5. Isi kredensial Cloudinary untuk mengaktifkan upload foto kamar. Tanpa Cloudinary, fitur upload foto tidak tersedia.
6. Deploy setelah database dan environment production siap.

Environment runtime yang diperlukan:

- `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`
- `SESSION_SECRET`
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` untuk upload foto

## Pemeriksaan

- `npm run lint`
- `npm run build`
