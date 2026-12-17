// Bukti hashing password untuk laporan Security Data.
// Jalankan: npx tsx scripts/demo-hash.ts
// Atau dengan password sendiri: npx tsx scripts/demo-hash.ts "PasswordKamu123"
import bcrypt from "bcryptjs";

async function main() {
  const password = process.argv[2] ?? "PasswordContoh123!";
  const rounds = 10;

  const h1 = await bcrypt.hash(password, rounds);
  const h2 = await bcrypt.hash(password, rounds);

  console.log("=== DEMO PASSWORD HASHING (bcrypt / bcryptjs) ===");
  console.log("Password asli       :", password);
  console.log("Hash pertama        :", h1);
  console.log("Hash kedua          :", h2);
  console.log("Hash pertama = kedua?", h1 === h2, "(beda, karena salt dibuat acak setiap kali)");
  console.log("");
  console.log("Struktur hash pertama:");
  console.log("  Versi algoritma   :", h1.slice(0, 4));
  console.log("  Cost (2^cost putaran):", h1.slice(4, 6));
  console.log("  Salt (22 karakter):", h1.slice(7, 29));
  console.log("  Hash (31 karakter):", h1.slice(29));
  console.log("  Total panjang     :", h1.length, "karakter");
  console.log("");
  console.log("Verifikasi dengan bcrypt.compare:");
  console.log("  password benar, hash 1 :", await bcrypt.compare(password, h1));
  console.log("  password benar, hash 2 :", await bcrypt.compare(password, h2));
  console.log("  password salah         :", await bcrypt.compare(password + "x", h1));
  console.log("");

  const start = Date.now();
  await bcrypt.hash(password, rounds);
  console.log(`Waktu 1x hashing    : ${Date.now() - start} ms`);
  console.log("(Sengaja lambat supaya serangan tebak-tebakan massal jadi mahal.)");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
