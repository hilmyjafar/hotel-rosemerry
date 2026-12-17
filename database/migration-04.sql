-- Migrasi 04: detail pembayaran (jenis, bank, referensi, uang diterima, nomor struk)
-- Jalankan SEKALI di phpMyAdmin (tab SQL).
USE hotel_management;

ALTER TABLE payments
  ADD COLUMN payment_type   ENUM('deposit','installment','settlement','refund') NOT NULL DEFAULT 'installment' AFTER payment_method,
  ADD COLUMN bank_name      VARCHAR(50)   NULL AFTER payment_type,
  ADD COLUMN reference_no   VARCHAR(60)   NULL AFTER bank_name,
  ADD COLUMN cash_received  DECIMAL(12,2) NULL AFTER reference_no,
  ADD COLUMN receipt_number VARCHAR(30)   NULL AFTER cash_received;

-- Isi nomor struk untuk pembayaran yang sudah ada (data uji)
UPDATE payments
SET receipt_number = CONCAT('PAY-', DATE_FORMAT(paid_at, '%Y%m%d'), '-', LPAD(id, 4, '0'))
WHERE receipt_number IS NULL;

ALTER TABLE payments
  MODIFY receipt_number VARCHAR(30) NOT NULL,
  ADD UNIQUE KEY uq_pay_receipt (receipt_number);
