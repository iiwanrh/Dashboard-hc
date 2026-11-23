// Aturan password & username — dipakai server (api/users.js, api/auth/password.js) dan klien.
export const USERNAME_RE = /^[a-zA-Z0-9._-]{3,30}$/;

// Mengembalikan pesan error, atau '' bila password sudah memenuhi syarat.
export function validatePassword(pw, username = '') {
  const p = String(pw || '');
  if (p.length < 8) return 'Password minimal 8 karakter.';
  if (p.length > 72) return 'Password maksimal 72 karakter.';
  if (!/[A-Za-z]/.test(p) || !/\d/.test(p)) return 'Password harus mengandung huruf dan angka.';
  if (username && p.toLowerCase() === String(username).toLowerCase()) return 'Password tidak boleh sama dengan username.';
  return '';
}

// Password acak 12 karakter (tanpa karakter yang mudah tertukar seperti 0/O, 1/l/I).
export function generatePassword(len = 12) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  const arr = new Uint32Array(len);
  globalThis.crypto.getRandomValues(arr);
  let out = '';
  for (const n of arr) out += chars[n % chars.length];
  return /[A-Za-z]/.test(out) && /\d/.test(out) ? out : generatePassword(len);
}
