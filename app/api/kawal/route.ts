import { unstable_cache } from 'next/cache';
import { connection } from 'next/server';
import { repo } from '@/lib/sheets/adapter';
import { approved, unik } from '@/lib/sheets/logic';
import { tangani } from '@/lib/log';

async function agregasi() {
  const db = await repo.readAll();
  const dukung = unik(db.dukungan_log), relawan = unik(db.relawan_log);
  const laporan = approved(db.laporan_masalah).map(r => ({
    id: String(r.id), judul: r.judul, lokasi: r.lokasi, ringkasan: r.ringkasan, kategori: r.kategori, sila: Number(r.sila),
    grid_x: Number(r.grid_x), grid_z: Number(r.grid_z), status: r.status_penanganan, mendesak: r.urgensi === 'mendesak',
    moderasi: 'approved', pelapor: r.pelapor, created_at: r.created_at, idempotency_key: String(r.id),
    dukungan_awal: Number(r.dukungan_awal || 0) + dukung.filter(d => d.laporan_id === r.id).length,
  }));
  const ids = new Set(laporan.map(l => l.id));
  const jadwal = approved(db.jadwal_kerja_bakti).map(j => ({
    id: j.id, laporan_id: j.laporan_id, judul: j.judul, tanggal: j.tanggal, alat: j.alat, kuota: Number(j.kuota), status: j.status,
    terisi_awal: Math.min(Number(j.kuota), relawan.filter(r => r.jadwal_id === j.id).length),
  }));
  const audit = db.audit_progres_log.filter(a => ids.has(String(a.laporan_id)))
    .map(a => ({ id: a.id, laporan_id: a.laporan_id, status: a.status_penanganan, catatan: a.catatan, alat_material: a.alat_material, aktor: a.aktor, created_at: String(a.created_at), idempotency_key: a.idempotency_key }))
    .sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 50);
  const n = (s: string) => laporan.filter(l => l.status === s).length;
  return { laporan, jadwal, audit, ringkasan: { menunggu: n('menunggu'), diproses: n('diproses'), selesai: n('selesai') }, diperbarui: new Date().toISOString() };
}
const ambil = unstable_cache(agregasi, ['kawal-agregasi'], { tags: ['kawal-data'], revalidate: 60 });
let terakhir: Awaited<ReturnType<typeof agregasi>> | undefined;

export async function GET() {
  await connection();
  return tangani('kawal', async () => {
    try { terakhir = await ambil(); return Response.json(terakhir); }
    catch (e) { if (terakhir) return Response.json({ ...terakhir, stale: true }); throw e; }
  });
}
