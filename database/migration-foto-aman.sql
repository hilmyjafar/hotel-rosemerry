-- Migrasi foto kamar: AMAN dijalankan berulang kali dan dari kondisi database apa pun.
-- Menambah kolom yang belum ada dan menghapus kolom lama (luas kamar dan link foto).
-- Jalankan di phpMyAdmin: pilih database hotel_management, tab SQL, tempel, klik Kirim.
USE hotel_management;
SET @db := DATABASE();

-- kapasitas
SET @sql := IF((SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'room_types' AND COLUMN_NAME = 'capacity') = 0,
  'ALTER TABLE room_types ADD COLUMN capacity TINYINT UNSIGNED NOT NULL DEFAULT 2', 'DO 0');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- jenis tempat tidur
SET @sql := IF((SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'room_types' AND COLUMN_NAME = 'bed_type') = 0,
  'ALTER TABLE room_types ADD COLUMN bed_type VARCHAR(30) NULL', 'DO 0');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- foto (disimpan di database)
SET @sql := IF((SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'room_types' AND COLUMN_NAME = 'photo_data') = 0,
  'ALTER TABLE room_types ADD COLUMN photo_data MEDIUMBLOB NULL', 'DO 0');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql := IF((SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'room_types' AND COLUMN_NAME = 'photo_mime') = 0,
  'ALTER TABLE room_types ADD COLUMN photo_mime VARCHAR(30) NULL', 'DO 0');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql := IF((SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'room_types' AND COLUMN_NAME = 'photo_updated_at') = 0,
  'ALTER TABLE room_types ADD COLUMN photo_updated_at TIMESTAMP NULL DEFAULT NULL', 'DO 0');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- kolom lama yang sudah tidak dipakai
SET @sql := IF((SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'room_types' AND COLUMN_NAME = 'room_size') > 0,
  'ALTER TABLE room_types DROP COLUMN room_size', 'DO 0');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql := IF((SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'room_types' AND COLUMN_NAME = 'photo_url') > 0,
  'ALTER TABLE room_types DROP COLUMN photo_url', 'DO 0');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- hasil akhir: daftar kolom tabel room_types
SHOW COLUMNS FROM room_types;
