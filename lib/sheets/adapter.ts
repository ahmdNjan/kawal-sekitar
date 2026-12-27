import 'server-only';
import { auth, sheets, type sheets_v4 } from '@googleapis/sheets';
import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import { amanSel, maskHp, maskNama } from './sanitize';
import { approved, unik, urutanRelawan, type Row } from './logic';

export const TABS = ['laporan_masalah', 'dukungan_log', 'jadwal_kerja_bakti', 'relawan_log', 'audit_progres_log'] as const;
type Tab = (typeof TABS)[number];
export type Db = Record<Tab, Row[]>;
export interface Lapor { judul: string; lokasi: string; ringkasan: string; kategori: string; sila: number; grid_x: number; grid_z: number; urgensi: string; nama: string; idempotency_key?: string }
export interface KawalRepository {
  readAll(): Promise<Db>;
  lapor(d: Lapor): Promise<{ id: string }>;
  dukung(laporanId: string, ip: string): Promise<{ duplikat: boolean }>;
  daftarRelawan(jadwalId: string, nama: string, hp: string): Promise<{ duplikat: boolean }>;
  usulBakti(d: { laporan_id: string; tanggal: string; alat: string; kuota: number; nama: string }, ip: string): Promise<{ id: string }>;
  catatProgres(secret: string, laporanId: string, status: string, catatan: string, alat: string): Promise<void>;
  ping(): Promise<void>;
}
export class AppError extends Error { constructor(public status: number, message: string) { super(message); } }

export const env = (k: string) => { const v = process.env[k]; if (!v) throw new Error(`Env ${k} belum diisi`); return v; };
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
let client: sheets_v4.Sheets | undefined;
export const api = () => client ??= sheets({ version: 'v4', auth: new auth.GoogleAuth({
  credentials: { client_email: env('GOOGLE_SERVICE_ACCOUNT_EMAIL'), private_key: env('GOOGLE_PRIVATE_KEY').replace(/\\n/g, '\n') },
  scopes: ['https://www.googleapis.com/auth/spreadsheets'],
}) });

export async function retry<T>(fn: () => Promise<T>, max = 4): Promise<T> {
  for (let i = 0; ; i++) {
    try { return await fn(); } catch (e) {
      const code = Number((e as { status?: number; code?: number }).status ?? (e as { code?: number }).code);
      if (i >= max - 1 || !(code === 429 || code >= 500)) throw e;
      await new Promise(r => setTimeout(r, 400 * 2 ** i + Math.random() * 200));
    }
  }
}

async function read(tabs: readonly Tab[]): Promise<Db> {
  const res = await retry(() => api().spreadsheets.values.batchGet({ spreadsheetId: env('GOOGLE_SHEET_ID'), ranges: [...tabs], valueRenderOption: 'UNFORMATTED_VALUE' }));
  const db = {} as Db;
  tabs.forEach((t, i) => {
    const [head = [], ...rows] = (res.data.valueRanges?.[i]?.values ?? []) as (string | number)[][];
    db[t] = rows.filter(r => r[0]).map(r => Object.fromEntries(head.map((h, j) => [String(h), r[j] ?? ''])));
  });
  return db;
}

export const append = (tab: Tab, row: (string | number)[]) => retry(() => api().spreadsheets.values.append({
  spreadsheetId: env('GOOGLE_SHEET_ID'), range: `${tab}!A1`, valueInputOption: 'RAW', insertDataOption: 'INSERT_ROWS', requestBody: { values: [row.map(amanSel)] },
}));
const now = () => new Date().toISOString();

async function tambahJadwal(d: Record<string, string | number>) {
  const sid = env('GOOGLE_SHEET_ID');
  const r = await retry(() => api().spreadsheets.values.get({ spreadsheetId: sid, range: 'jadwal_kerja_bakti!1:1' }));
  const h = ((r.data.values?.[0] ?? []) as unknown[]).map(String);
  if (!h.includes('pengusul_hash')) {
    await retry(() => api().spreadsheets.values.update({ spreadsheetId: sid, range: 'jadwal_kerja_bakti!' + String.fromCharCode(65 + h.length) + '1', valueInputOption: 'RAW', requestBody: { values: [['pengusul_hash']] } }));
    h.push('pengusul_hash');
  }
  await append('jadwal_kerja_bakti', h.map(k => d[k] ?? ''));
}

export const repo: KawalRepository = {
  readAll: () => read(TABS),
  async lapor(d) {
    const key = d.idempotency_key ?? randomUUID();
    const lama = (await read(['laporan_masalah'])).laporan_masalah.find(r => r.idempotency_key === key);
    if (lama) return { id: String(lama.id) };
    const id = `L-${randomUUID().slice(0, 8)}`, t = now();
    await append('laporan_masalah', [id, d.judul, d.lokasi, d.ringkasan, d.kategori, d.sila, d.grid_x, d.grid_z, d.urgensi, 'menunggu', 'pending', maskNama(d.nama), 0, t, key]);
    await append('audit_progres_log', [randomUUID(), id, 'menunggu', 'Laporan diterima, menunggu verifikasi', '-', 'Sistem', t, `${id}:menunggu:${t}`]);
    return { id };
  },
  async dukung(laporanId, ip) {
    const db = await read(['laporan_masalah', 'dukungan_log']);
    if (!approved(db.laporan_masalah).some(r => r.id === laporanId)) throw new AppError(404, 'Laporan tidak ditemukan');
    const key = sha(ip + env('VOTE_HASH_SALT') + laporanId);
    if (db.dukungan_log.some(r => r.idempotency_key === key)) return { duplikat: true };
    await append('dukungan_log', [randomUUID(), laporanId, key, now(), key]);
    return { duplikat: false };
  },
  async daftarRelawan(jadwalId, nama, hp) {
    const db = await read(['jadwal_kerja_bakti', 'relawan_log']);
    const j = approved(db.jadwal_kerja_bakti).find(r => r.id === jadwalId && r.status === 'buka');
    if (!j) throw new AppError(404, 'Jadwal tidak tersedia');
    const key = sha(jadwalId + env('VOTE_HASH_SALT') + hp.replace(/^\+62/, '0'));
    if (urutanRelawan(db.relawan_log, jadwalId, key) >= 0) {
      if (urutanRelawan(db.relawan_log, jadwalId, key) >= Number(j.kuota)) throw new AppError(409, 'Kuota penuh');
      return { duplikat: true };
    }
    if (unik(db.relawan_log.filter(r => r.jadwal_id === jadwalId)).length >= Number(j.kuota)) throw new AppError(409, 'Kuota penuh');
    await append('relawan_log', [randomUUID(), jadwalId, maskNama(nama), maskHp(hp), now(), key]);
    // Baca ulang: urutan baris menentukan pemenang bila dua orang berebut kursi terakhir
    const after = (await read(['relawan_log'])).relawan_log;
    if (urutanRelawan(after, jadwalId, key) >= Number(j.kuota)) throw new AppError(409, 'Kuota penuh');
    return { duplikat: false };
  },
  async usulBakti(d, ip) {
    const db = await read(['laporan_masalah', 'jadwal_kerja_bakti']);
    const lap = approved(db.laporan_masalah).find(r => r.id === d.laporan_id);
    if (!lap) throw new AppError(404, 'Laporan tidak ditemukan');
    const hari = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
    if (d.tanggal < hari(0) || d.tanggal > hari(90)) throw new AppError(400, 'Tanggal harus dalam 90 hari ke depan');
    const pengusul = sha(ip + env('VOTE_HASH_SALT') + 'usul');
    const menunggu = db.jadwal_kerja_bakti.filter(r => r.status_moderasi === 'pending');
    const kembar = menunggu.find(r => r.pengusul_hash === pengusul && r.laporan_id === d.laporan_id && r.tanggal === d.tanggal);
    if (kembar) return { id: String(kembar.id) };
    if (menunggu.filter(r => r.pengusul_hash === pengusul).length >= 2) throw new AppError(429, 'Kamu sudah punya 2 usulan yang menunggu verifikasi. Tunggu pengurus memeriksanya.');
    if (menunggu.filter(r => r.laporan_id === d.laporan_id).length >= 3) throw new AppError(409, 'Laporan ini sudah punya 3 usulan yang menunggu verifikasi.');
    if (menunggu.length >= 30) throw new AppError(503, 'Antrean usulan sedang penuh, coba lagi nanti.');
    const id = 'J-' + randomUUID().slice(0, 8);
    await tambahJadwal({ id, laporan_id: d.laporan_id, judul: 'Usulan: ' + lap.judul, tanggal: d.tanggal, alat: d.alat, kuota: d.kuota, status: 'buka', status_moderasi: 'pending', pengusul_hash: pengusul });
    return { id };
  },
  async catatProgres(secret, laporanId, status, catatan, alat) {
    if (!timingSafeEqual(Buffer.from(sha(secret)), Buffer.from(sha(env('ADMIN_SECRET'))))) throw new AppError(401, 'Tidak diizinkan');
    const t = now();
    await append('audit_progres_log', [randomUUID(), laporanId, status, catatan, alat, 'Pengurus', t, `${laporanId}:${status}:${t}`]);
  },
  async ping() { await retry(() => api().spreadsheets.get({ spreadsheetId: env('GOOGLE_SHEET_ID'), fields: 'spreadsheetId' }), 2); },
};
