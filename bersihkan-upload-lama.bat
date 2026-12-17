@echo off
chcp 65001 >nul
echo Membersihkan sisa kode upload lama...
if exist "src\app\api\admin\room-types\upload" (
  rmdir /s /q "src\app\api\admin\room-types\upload"
  echo - folder upload lama sudah dihapus
) else (
  echo - tidak ada folder upload lama, aman
)
echo.
echo Selesai. Sekarang jalankan ulang: npm run dev
pause
