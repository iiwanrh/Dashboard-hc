// Pengganti pemanggilan login.php / logout.php / whoami.php / api.php di app.js lama.
// Sekarang semua lewat serverless function di /api (lihat folder api/ di root project).
export async function api(t, m, b, id) {
  const r = await fetch(`/api/data?t=${t}${id ? '&id=' + id : ''}`, {
    method: m || 'GET',
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json' },
    body: b ? JSON.stringify(b) : undefined,
  });
  if (r.status === 401) {
    const err = new Error('Sesi berakhir');
    err.unauthorized = true;
    throw err;
  }
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  return j;
}

export async function whoami() {
  const r = await fetch('/api/auth/whoami', { cache: 'no-store' });
  return r.json();
}

export async function login(username, password) {
  const r = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  const j = await r.json();
  if (!r.ok || j.error) throw new Error(j.error || 'Login gagal');
  return j;
}

// Aksi Super Admin: menyetujui/menolak pengajuan tambah/ubah/hapus data (lihat api/approvals.js).
export async function approvalAction(id, action, note) {
  const r = await fetch('/api/approvals', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, action, note }),
  });
  const j = await r.json();
  if (!r.ok || j.error) throw new Error(j.error || 'Gagal memproses pengajuan');
  return j;
}

// Keputusan status oleh Super Admin (lihat api/status.js).
export async function setStatus(table, id, status) {
  const r = await fetch('/api/status', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ table, id, status }),
  });
  const j = await r.json();
  if (!r.ok || j.error) throw new Error(j.error || 'Gagal mengubah status');
  return j;
}

export async function logout() {
  try {
    await fetch('/api/auth/logout', { method: 'POST' });
  } catch {
    // abaikan — tetap keluar di sisi client walau request gagal
  }
}

// ---- Akun & password ----
async function jf(url, method, body) {
  const r = await fetch(url, {
    method,
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  let j = {};
  try { j = await r.json(); } catch { /* respons kosong */ }
  if (r.status === 401) { const e = new Error(j.error || 'Sesi berakhir'); e.unauthorized = true; throw e; }
  if (!r.ok || j.error) throw new Error(j.error || 'Permintaan gagal');
  return j;
}
export const listUsers = () => jf('/api/users', 'GET');
export const createUser = (b) => jf('/api/users', 'POST', b);
export const updateUser = (b) => jf('/api/users', 'PUT', b);
export const deleteUser = (id) => jf('/api/users?id=' + id, 'DELETE');
export const changePassword = (oldPassword, newPassword) => jf('/api/auth/password', 'POST', { oldPassword, newPassword });
