import { revalidateTag } from 'next/cache';
import { cookies } from 'next/headers';
import { connection } from 'next/server';
import { z } from 'zod';
import { AppError, repo } from '@/lib/sheets/adapter';
import { bacaLog, putuskan, rekomendasi, ubahStatus } from '@/lib/sheets/admin';
import { unik } from '@/lib/sheets/logic';
import { COOKIE, buatToken, cekSandi, sesiSaatIni } from '@/lib/admin-auth';
import { tangani } from '@/lib/log';

const id = z.string().regex(/^[\w-]{1,40}$/);
const objek = z.enum(['laporan', 'jadwal']);
const catatan = z.string().trim().max(300);
const skema = z.discriminatedUnion('aksi', [
  z.object({ aksi: z.literal('masuk'), peran: z.enum(['moderator', 'sekdes']), sandi: z.string().min(1).max(200) }),
  z.object({ aksi: z.literal('keluar') }),
  z.object({ aksi: z.literal('rekomendasi'), objek, id, keputusan: z.enum(['setuju', 'tolak']), catatan }),
  z.object({ aksi: z.literal('putuskan'), objek, id, keputusan: z.enum(['setujui', 'tolak']), alasan: catatan }),
  z.object({ aksi: z.literal('status'), id, status: z.enum(['menunggu', 'diproses', 'selesai']), catatan: catatan.min(3), alat: z.string().trim().max(200).default('') }),
]);
const NS = { headers: { 'Cache-Control': 'no-store' } };
const gagal = new Map<string, { n: number; sampai: number }>();

export async function GET() {
  await connection();
  return tangani('admin-get', async () => {
    const s = await sesiSaatIni();
    if (!s) return Response.json({ error: 'Belum masuk' }, { status: 401, ...NS });
    const [db, log] = await Promise.all([repo.readAll(), bacaLog()]);
    const relawan = unik(db.relawan_log), dukung = unik(db.dukungan_log);
    const laporan = db.laporan_masalah.map(l => ({ ...l, dukungan: Number(l.dukungan_awal || 0) + dukung.filter(x => x.laporan_id === l.id).length } as Record<string, string | number>));
    const jadwal = db.jadwal_kerja_bakti.map(j => { const x: Record<string, string | number> = { ...j, terisi: relawan.filter(r => r.jadwal_id === j.id).length }; delete x.pengusul_hash; return x; });
    return Response.json({ sesi: s, laporan, jadwal, audit: [...db.audit_progres_log].reverse(), log }, NS);
  });
}

export function POST(req: Request) {
  return tangani('admin-post', async () => {
    const o = req.headers.get('origin');
    if (!o || new URL(o).host !== req.headers.get('host')) throw new AppError(403, 'Asal permintaan tidak valid');
    const p = skema.safeParse(await req.json().catch(() => null));
    if (!p.success) throw new AppError(400, 'Data tidak valid');
    const d = p.data, jar = await cookies();
    if (d.aksi === 'masuk') {
      const ip = req.headers.get('x-real-ip') ?? req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'lokal';
      const g = gagal.get(ip);
      if (g && g.n >= 5 && g.sampai > Date.now()) throw new AppError(429, 'Terlalu banyak percobaan. Coba lagi dalam 15 menit.');
      if (!cekSandi(d.peran, d.sandi)) {
        gagal.set(ip, { n: (g && g.sampai > Date.now() ? g.n : 0) + 1, sampai: Date.now() + 15 * 60_000 });
        await new Promise(r => setTimeout(r, 700));
        throw new AppError(401, 'Peran atau sandi salah');
      }
      gagal.delete(ip);
      jar.set(COOKIE, buatToken(d.peran), { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: '/', maxAge: 43200 });
      return Response.json({ ok: true }, NS);
    }
    if (d.aksi === 'keluar') { jar.delete(COOKIE); return Response.json({ ok: true }, NS); }
    const s = await sesiSaatIni();
    if (!s) throw new AppError(401, 'Sesi berakhir, silakan masuk lagi');
    if (d.aksi === 'rekomendasi') await rekomendasi(s, d);
    else if (d.aksi === 'putuskan') await putuskan(s, d);
    else await ubahStatus(s, d);
    revalidateTag('kawal-data', { expire: 0 });
    return Response.json({ ok: true }, NS);
  });
}
