-- Migrasi 02: tabel tamu, reservasi, pembayaran, invoice
-- Jalankan SEKALI di phpMyAdmin (tab SQL).
USE hotel_management;

CREATE TABLE guests (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  full_name  VARCHAR(100) NOT NULL,
  phone      VARCHAR(30)  NOT NULL,
  email      VARCHAR(100) NULL,
  address    TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_guests_name (full_name),
  INDEX idx_guests_phone (phone)
) ENGINE=InnoDB;

CREATE TABLE reservations (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  reservation_code VARCHAR(20)   NOT NULL UNIQUE,
  guest_id         INT NOT NULL,
  room_id          INT NOT NULL,
  created_by       INT NOT NULL,
  check_in         DATE NOT NULL,
  check_out        DATE NOT NULL,
  nights           SMALLINT UNSIGNED NOT NULL,
  price_per_night  DECIMAL(12,2) NOT NULL,          -- harga saat dipesan (snapshot)
  total_price      DECIMAL(12,2) NOT NULL,
  status           ENUM('booked','checked_in','checked_out','cancelled') NOT NULL DEFAULT 'booked',
  notes            VARCHAR(500) NULL,
  checked_in_at    DATETIME NULL,
  checked_out_at   DATETIME NULL,
  created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT chk_res_dates CHECK (check_out > check_in),
  CONSTRAINT fk_res_guest FOREIGN KEY (guest_id)   REFERENCES guests(id) ON DELETE RESTRICT,
  CONSTRAINT fk_res_room  FOREIGN KEY (room_id)    REFERENCES rooms(id)  ON DELETE RESTRICT,
  CONSTRAINT fk_res_user  FOREIGN KEY (created_by) REFERENCES users(id)  ON DELETE RESTRICT,
  INDEX idx_res_room_dates (room_id, check_in, check_out),
  INDEX idx_res_status_dates (status, check_in, check_out),
  INDEX idx_res_guest (guest_id)
) ENGINE=InnoDB;

CREATE TABLE payments (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  reservation_id INT NOT NULL,
  amount         DECIMAL(12,2) NOT NULL,
  payment_method ENUM('cash','transfer') NOT NULL,
  paid_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  received_by    INT NOT NULL,
  note           VARCHAR(255) NULL,
  CONSTRAINT chk_pay_amount CHECK (amount > 0),
  CONSTRAINT fk_pay_res  FOREIGN KEY (reservation_id) REFERENCES reservations(id) ON DELETE RESTRICT,
  CONSTRAINT fk_pay_user FOREIGN KEY (received_by)    REFERENCES users(id)        ON DELETE RESTRICT,
  INDEX idx_pay_res (reservation_id),
  INDEX idx_pay_paid_at (paid_at)
) ENGINE=InnoDB;

CREATE TABLE invoices (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  reservation_id INT NOT NULL UNIQUE,               -- satu reservasi maksimal satu invoice
  invoice_number VARCHAR(30) NOT NULL UNIQUE,
  total_amount   DECIMAL(12,2) NOT NULL,
  issued_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by     INT NOT NULL,
  CONSTRAINT fk_inv_res  FOREIGN KEY (reservation_id) REFERENCES reservations(id) ON DELETE RESTRICT,
  CONSTRAINT fk_inv_user FOREIGN KEY (created_by)     REFERENCES users(id)        ON DELETE RESTRICT
) ENGINE=InnoDB;
