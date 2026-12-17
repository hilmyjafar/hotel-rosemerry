-- Migrasi 03: jam standar check-in dan check-out hotel
-- Jalankan SEKALI di phpMyAdmin (tab SQL).
USE hotel_management;

ALTER TABLE hotel_settings
  ADD COLUMN checkin_time  TIME NOT NULL DEFAULT '14:00:00',
  ADD COLUMN checkout_time TIME NOT NULL DEFAULT '12:00:00';
