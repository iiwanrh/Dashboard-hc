// Membuat hash bcrypt + perintah SQL untuk ganti password / tambah akun.
// Pakai (di folder proyek, setelah `npm install`):
//   node scripts/hash-password.js "PasswordBaru123"
// Tips: hindari karakter $ " ! ` di dalam password agar tidak diubah oleh terminal.
import bcrypt from 'bcryptjs';

const pw = process.argv[2];
if (!pw || pw.length < 8) {
  console.error('Pakai: node scripts/hash-password.js "PasswordBaru123"  (minimal 8 karakter)');
  process.exit(1);
}
const hash = bcrypt.hashSync(pw, 10);
console.log('\nHash bcrypt (salin seluruhnya):\n' + hash + '\n');
console.log('-- Ganti password akun yang sudah ada:');
console.log(`UPDATE users SET password = '${hash}' WHERE username = 'NAMA_USER';\n`);
console.log("-- Tambah akun baru (role: 'admin' atau 'superadmin'):");
console.log(`INSERT INTO users (username, password, nama, role) VALUES ('NAMA_USER', '${hash}', 'Nama Lengkap', 'admin');\n`);
