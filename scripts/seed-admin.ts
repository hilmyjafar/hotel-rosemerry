import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import mysql from "mysql2/promise";
import bcrypt from "bcryptjs";

async function main() {
  const username = process.env.ADMIN_USERNAME;
  const password = process.env.ADMIN_PASSWORD;
  if (!username || !password) {
    throw new Error("Set ADMIN_USERNAME and ADMIN_PASSWORD before creating the admin user.");
  }
  if (password.length < 12) {
    throw new Error("ADMIN_PASSWORD must be at least 12 characters long.");
  }

  const conn = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl: process.env.DB_SSL === "true" ? {} : undefined,
  });

  const hash = await bcrypt.hash(password, 10);
  await conn.execute(
    "INSERT INTO users (username, full_name, password_hash, role) VALUES (?, ?, ?, 'admin')",
    [username, "Administrator", hash]
  );
  console.log("Admin user created.");
  await conn.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});