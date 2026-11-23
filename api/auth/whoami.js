// Pengganti whoami.php — memeriksa ke database agar akun yang sudah dihapus tidak dianggap login.
import { getActiveSession } from '../../lib/auth.js';

export default async function handler(req, res) {
  try {
    const session = await getActiveSession(req);
    if (!session) {
      res.status(200).json({ login: false });
      return;
    }
    res.status(200).json({ login: true, nama: session.nama || '', username: session.username || '', role: session.role || 'admin' });
  } catch {
    res.status(200).json({ login: false });
  }
}
