import type { Audit, Jadwal, Kategori, Laporan, Sila, Status } from '@/types/kawal';
export const KATEGORI: Kategori[] = ['Banjir/Drainase', 'Sampah', 'Akses Disabilitas', 'Penerangan/Jalan', 'Rumah Ibadah & Fasum'];
export const SILA = ['Ketuhanan', 'Kemanusiaan', 'Persatuan', 'Musyawarah', 'Keadilan'];
const L = (id: string, judul: string, lokasi: string, ringkasan: string, k: number, sila: Sila, x: number, z: number, status: Status, mendesak: boolean, n: number): Laporan =>
  ({ id, judul, lokasi, ringkasan, kategori: KATEGORI[k], sila, grid_x: x, grid_z: z, status, mendesak, moderasi: 'approved', pelapor: 'Warga', dukungan_awal: n, created_at: '2026-12-10', idempotency_key: id });
export const LAPORAN: Laporan[] = [
  L('L1', 'Parit tersumbat', 'Gang Melati', 'Air meluap ke rumah setiap hujan deras.', 0, 4, -4, -2, 'menunggu', true, 24),
  L('L2', 'Sampah dekat musala', 'Jalan Kenanga', 'Tumpukan sampah mengganggu jalan menuju rumah ibadah.', 4, 1, 2, -4, 'diproses', false, 17),
  L('L3', 'Trotoar tanpa ramp', 'Depan Puskesmas', 'Pengguna kursi roda tidak bisa naik.', 2, 2, 4, 2, 'menunggu', false, 12),
  L('L4', 'Lampu jalan mati', 'Simpang Cempaka', 'Gelap dan rawan saat malam.', 3, 5, -2, 4, 'selesai', false, 31),
  L('L5', 'Titik buang sampah liar', 'Lapangan RW', 'Perlu dibersihkan bersama warga.', 1, 3, 0, 1, 'diproses', false, 9),
];
export const JADWAL: Jadwal[] = [
  { id: 'J1', laporan_id: 'L1', judul: 'Bersihkan parit Gang Melati', tanggal: '2026-12-27', alat: 'Cangkul, sarung tangan, karung', kuota: 20, terisi_awal: 13, status: 'buka' },
  { id: 'J2', laporan_id: 'L5', judul: 'Pungut sampah lapangan', tanggal: '2027-01-03', alat: 'Sapu lidi, kantong sampah', kuota: 15, terisi_awal: 15, status: 'penuh' },
];
const A = (id: string, laporan_id: string, status: Status, catatan: string, created_at: string): Audit =>
  ({ id, laporan_id, status, catatan, aktor: 'Pengurus RW', created_at, idempotency_key: `${laporan_id}:${status}:${created_at}` });
export const AUDIT: Audit[] = [
  A('A1', 'L4', 'selesai', 'Lampu diganti dan sudah menyala.', '2026-12-18'),
  A('A2', 'L2', 'diproses', 'Jadwal angkut sampah sudah diajukan.', '2026-12-15'),
  A('A3', 'L5', 'diproses', 'Kerja bakti dijadwalkan.', '2026-12-12'),
];
