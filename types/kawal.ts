export type Status = 'menunggu' | 'diproses' | 'selesai';
export type Sila = 1 | 2 | 3 | 4 | 5;
export type Kategori = 'Banjir/Drainase' | 'Sampah' | 'Akses Disabilitas' | 'Penerangan/Jalan' | 'Rumah Ibadah & Fasum';
export interface Laporan { id: string; judul: string; lokasi: string; ringkasan: string; kategori: Kategori; sila: Sila; grid_x: number; grid_z: number; status: Status; mendesak: boolean; moderasi: 'pending' | 'approved' | 'rejected'; pelapor: string; dukungan_awal: number; created_at: string; idempotency_key: string }
export interface Dukungan { id: string; laporan_id: string; device_hash: string; created_at: string; idempotency_key: string }
export interface Jadwal { id: string; laporan_id: string; judul: string; tanggal: string; alat: string; kuota: number; terisi_awal: number; status: 'buka' | 'penuh' | 'selesai' }
export interface Relawan { id: string; jadwal_id: string; nama: string; no_hp: string; created_at: string; idempotency_key: string }
export interface Audit { id: string; laporan_id: string; status: Status; catatan: string; aktor: string; created_at: string; idempotency_key: string }
export interface Layers { malam: boolean; banjir: boolean; akses: boolean; bakti: boolean }
export type View = '3d' | 'sila' | 'denah';
