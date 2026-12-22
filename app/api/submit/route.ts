import { revalidateTag } from 'next/cache';
import { z } from 'zod';
import { AppError, repo } from '@/lib/sheets/adapter';
import { tangani } from '@/lib/log';

const teks = (max: number) => z.string().max(max).refine(s => s.trim().length >= 3, 'Minimal 3 karakter');
const id = z.string().regex(/^[\w-]{1,40}$/);
const skema = z.discriminatedUnion('aksi', [
  z.object({ aksi: z.literal('lapor'), judul: teks(100), lokasi: teks(100), ringkasan: teks(500), nama: teks(60),
    kategori: z.enum(['Banjir/Drainase', 'Sampah', 'Akses Disabilitas', 'Penerangan/Jalan', 'Rumah Ibadah & Fasum']),
    sila: z.coerce.number().int().min(1).max(5), grid_x: z.coerce.number().min(-6).max(6), grid_z: z.coerce.number().min(-6).max(6),
    urgensi: z.enum(['rendah', 'sedang', 'mendesak']).default('sedang'), idempotency_key: z.string().uuid().optional() }),
  z.object({ aksi: z.literal('dukungan'), laporan_id: id }),
  z.object({ aksi: z.literal('usul_bakti'), laporan_id: id, tanggal: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), alat: teks(200), kuota: z.coerce.number().int().min(3).max(100), nama: teks(60) }),
  z.object({ aksi: z.literal('relawan'), jadwal_id: id, nama: teks(60), hp: z.string().regex(/^(\+62|0)\d{8,13}$/, 'Nomor HP tidak valid') }),
]);
// Per instance serverless: rem dasar, bukan jaminan global
const hits = new Map<string, number[]>();
function batasi(ip: string, maks = 8, jendela = 60_000) {
  const t = Date.now(), a = (hits.get(ip) ?? []).filter(x => t - x < jendela);
  if (a.length >= maks) throw new AppError(429, 'Terlalu banyak permintaan, tunggu 1 menit.');
  if (hits.size > 5000) hits.clear();
  hits.set(ip, [...a, t]);
}

export function POST(req: Request) {
  return tangani('submit', async () => {
    const ip = req.headers.get('x-real-ip') ?? req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'lokal';
    batasi(ip);
    const p = skema.safeParse(await req.json().catch(() => null));
    if (!p.success) return Response.json({ error: 'Data tidak valid', detail: p.error.flatten().fieldErrors }, { status: 400 });
    const d = p.data;
    if (d.aksi === 'usul_bakti') batasi(ip + ':usul', 3, 3_600_000);
    const hasil = d.aksi === 'lapor' ? await repo.lapor(d)
      : d.aksi === 'dukungan' ? await repo.dukung(d.laporan_id, ip)
      : d.aksi === 'usul_bakti' ? await repo.usulBakti(d, ip)
      : await repo.daftarRelawan(d.jadwal_id, d.nama, d.hp);
    revalidateTag('kawal-data', { expire: 0 });
    return Response.json({ ok: true, ...hasil }, { status: d.aksi === 'lapor' ? 201 : 200 });
  });
}
