// Sumber kebenaran tunggal: siapa boleh mengisi status apa.
// Dipakai server (api/*) dan klien (RecordModal, core.js).
export const STATUS_RULES = {
  manpower: {
    dateField: 'tgl_keputusan',
    defaultValue: 'Diajukan',
    adminValues: ['Diajukan'],
    superValues: ['Pending', 'Diterima', 'Ditolak'],
    finalValues: ['Diterima', 'Ditolak'], // mengisi tanggal keputusan
  },
  honor: {
    dateField: 'tgl_dibayar',
    defaultValue: 'Belum diajukan',
    adminValues: ['Belum diajukan', 'Diajukan'],
    superValues: ['Dibayar'],
    superFrom: ['Diajukan'], // hanya boleh dibayar bila sudah diajukan
    finalValues: ['Dibayar'],
  },
};

export const isSuperStatus = (table, v) => !!STATUS_RULES[table]?.superValues.includes(v);

// Membersihkan data kiriman admin sebelum masuk antrean approval / database.
export function sanitizeAdminData(table, data, existing) {
  const rule = STATUS_RULES[table];
  if (!rule) return data;
  const out = { ...data };
  delete out[rule.dateField]; // diisi otomatis server saat Super Admin memutuskan

  // Sudah diputuskan Super Admin -> admin tidak boleh mengubah status lagi.
  if (existing && isSuperStatus(table, existing.status)) {
    delete out.status;
    return out;
  }
  if (!existing) {
    if (!rule.adminValues.includes(out.status)) out.status = rule.defaultValue;
  } else if ('status' in out && !rule.adminValues.includes(out.status)) {
    throw new Error(`Status "${out.status}" hanya dapat ditetapkan oleh Super Admin.`);
  }
  return out;
}
