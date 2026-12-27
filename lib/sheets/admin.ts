import 'server-only';
import { randomUUID } from 'node:crypto';
import { AppError, api, append, env, repo, retry } from './adapter';
import { amanSel } from './sanitize';
import type { Row } from './logic';
import type { Peran } from '../admin-auth';

export type Objek = 'laporan' | 'jadwal';
export interface Sesi { peran: Peran; nama: string }
const TAB = { laporan: 'laporan_masalah', jadwal: 'jadwal_kerja_bakti' } as const;
const LOG = ['id', 'objek', 'objek_id', 'aksi', 'aktor', 'peran', 'catatan', 'created_at'];
const sid = () => env('GOOGLE_SHEET_ID');
const now = () => new Date().toISOString();
const huruf = (n: number) => { let s = ''; for (let i = n + 1; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + ((i - 1) % 26)) + s; return s; };

async function kepala(tab: string, perlu: string[]) {
  const r = await retry(() => api().spreadsheets.values.get({ spreadsheetId: sid(), range: `${tab}!1:1` }));
  const h = ((r.data.values?.[0] ?? []) as unknown[]).map(String);
  const baru = perlu.filter(k => !h.includes(k));
  if (baru.length) {
    await retry(() => api().spreadsheets.values.update({ spreadsheetId: sid(), range: `${tab}!${huruf(h.length)}1`, valueInputOption: 'RAW', requestBody: { values: [baru] } }));
    h.push(...baru);
  }
  return h;
}
let logSiap = false;
async function siapkanLog() {
  if (logSiap) return;
  const m = await retry(() => api().spreadsheets.get({ spreadsheetId: sid(), fields: 'sheets.properties.title' }));
  if (!m.data.sheets?.some(x => x.properties?.title === 'moderasi_log')) {
    try { await retry(() => api().spreadsheets.batchUpdate({ spreadsheetId: sid(), requestBody: { requests: [{ addSheet: { properties: { title: 'moderasi_log' } } }] } })); } catch {}
  }
  await kepala('moderasi_log', LOG);
  logSiap = true;
}
async function catat(s: Sesi, objek: string, id: string, aksi: string, catatan: string) {
  await siapkanLog();
  await retry(() => api().spreadsheets.values.append({ spreadsheetId: sid(), range: 'moderasi_log!A1', valueInputOption: 'RAW', insertDataOption: 'INSERT_ROWS', requestBody: { values: [[randomUUID(), objek, id, aksi, s.nama, s.peran, catatan, now()].map(amanSel)] } }));
}
async function ubah(tab: string, id: string, nilai: Record<string, string | number>) {
  const h = await kepala(tab, Object.keys(nilai));
  const kol = await retry(() => api().spreadsheets.values.get({ spreadsheetId: sid(), range: `${tab}!A:A` }));
  const baris = (kol.data.values ?? []).findIndex(r => String(r[0]) === id);
  if (baris < 1) throw new AppError(404, 'Data tidak ditemukan');
  await retry(() => api().spreadsheets.values.batchUpdate({ spreadsheetId: sid(), requestBody: { valueInputOption: 'RAW', data: Object.entries(nilai).map(([k, v]) => ({ range: `${tab}!${huruf(h.indexOf(k))}${baris + 1}`, values: [[typeof v === 'string' ? amanSel(v) : v]] })) } }));
}
async function ambil(objek: Objek, id: string): Promise<Row> {
  const db = await repo.readAll();
  const r = (objek === 'laporan' ? db.laporan_masalah : db.jadwal_kerja_bakti).find(x => String(x.id) === id);
  if (!r) throw new AppError(404, 'Data tidak ditemukan');
  return r;
}

export async function rekomendasi(s: Sesi, d: { objek: Objek; id: string; keputusan: 'setuju' | 'tolak'; catatan: string }) {
  if (s.peran !== 'moderator') throw new AppError(403, 'Hanya moderator yang dapat memverifikasi');
  if (d.keputusan === 'tolak' && d.catatan.length < 5) throw new AppError(400, 'Alasan penolakan wajib diisi (minimal 5 karakter)');
  if ((await ambil(d.objek, d.id)).status_moderasi !== 'pending') throw new AppError(409, 'Data ini sudah diputuskan');
  if (d.keputusan === 'tolak') await ubah(TAB[d.objek], d.id, { status_moderasi: 'rejected', rekomendasi: 'tolak', catatan_moderator: d.catatan, alasan_tolak: d.catatan, diputuskan_oleh: s.nama + ' (moderator)', diputuskan_at: now() });
  else await ubah(TAB[d.objek], d.id, { rekomendasi: 'setuju', catatan_moderator: d.catatan });
  await catat(s, d.objek, d.id, d.keputusan === 'tolak' ? 'ditolak moderator' : 'direkomendasikan', d.catatan);
}
export async function putuskan(s: Sesi, d: { objek: Objek; id: string; keputusan: 'setujui' | 'tolak'; alasan: string }) {
  if (s.peran !== 'sekdes') throw new AppError(403, 'Hanya Sekdes yang dapat menyetujui');
  if (d.keputusan === 'tolak' && d.alasan.length < 5) throw new AppError(400, 'Alasan penolakan wajib diisi (minimal 5 karakter)');
  const r = await ambil(d.objek, d.id);
  if (r.status_moderasi !== 'pending') throw new AppError(409, 'Data ini sudah diputuskan');
  const oleh = { diputuskan_oleh: s.nama + ' (sekdes)', diputuskan_at: now() };
  if (d.keputusan === 'setujui') {
    if (r.rekomendasi !== 'setuju') throw new AppError(409, 'Belum diverifikasi moderator');
    await ubah(TAB[d.objek], d.id, { status_moderasi: 'approved', ...oleh });
  } else await ubah(TAB[d.objek], d.id, { status_moderasi: 'rejected', alasan_tolak: d.alasan, ...oleh });
  await catat(s, d.objek, d.id, d.keputusan === 'setujui' ? 'disetujui sekdes' : 'ditolak sekdes', d.alasan);
}
export async function ubahStatus(s: Sesi, d: { id: string; status: 'menunggu' | 'diproses' | 'selesai'; catatan: string; alat: string }) {
  const r = await ambil('laporan', d.id);
  if (r.status_moderasi !== 'approved') throw new AppError(409, 'Laporan belum tayang');
  if (r.status_penanganan === d.status) throw new AppError(409, 'Status sudah sama');
  await ubah('laporan_masalah', d.id, { status_penanganan: d.status });
  const t = now();
  await append('audit_progres_log', [randomUUID(), d.id, d.status, d.catatan, d.alat || '-', 'Pengurus', t, `${d.id}:${d.status}:${t}`]);
  await catat(s, 'laporan', d.id, 'status ' + d.status, d.catatan);
}
export async function bacaLog(): Promise<Row[]> {
  try {
    const r = await retry(() => api().spreadsheets.values.get({ spreadsheetId: sid(), range: 'moderasi_log', valueRenderOption: 'UNFORMATTED_VALUE' }));
    const [h = [], ...rows] = (r.data.values ?? []) as (string | number)[][];
    return rows.filter(x => x[0]).map(x => Object.fromEntries(h.map((k, j) => [String(k), x[j] ?? '']))).reverse().slice(0, 40);
  } catch { return []; }
}
