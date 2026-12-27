import 'server-only';
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';

export type Peran = 'moderator' | 'sekdes';
export const COOKIE = 'kawal_admin';
const sha = (s: string) => createHash('sha256').update(s).digest();
const sama = (a: string, b: string) => timingSafeEqual(sha(a), sha(b));
const rahasia = () => { const s = process.env.SESSION_SECRET; if (!s || s.length < 32) throw new Error('SESSION_SECRET minimal 32 karakter'); return s; };
const ttd = (s: string) => createHmac('sha256', rahasia()).update(s).digest('base64url');

export function cekSandi(peran: Peran, sandi: string) {
  const e = process.env[peran === 'moderator' ? 'ADMIN_MODERATOR_SANDI' : 'ADMIN_SEKDES_SANDI'];
  return !!e && e.length >= 12 && sama(sandi, e);
}
export const namaPeran = (p: Peran) => process.env[p === 'moderator' ? 'ADMIN_MODERATOR_NAMA' : 'ADMIN_SEKDES_NAMA'] || (p === 'moderator' ? 'Moderator' : 'Sekdes');
export function buatToken(peran: Peran) {
  const isi = Buffer.from(JSON.stringify({ p: peran, exp: Date.now() + 12 * 3_600_000 })).toString('base64url');
  return isi + '.' + ttd(isi);
}
export function bacaToken(t?: string) {
  if (!t) return null;
  const [isi, tt] = t.split('.');
  if (!isi || !tt || !sama(tt, ttd(isi))) return null;
  try {
    const o = JSON.parse(Buffer.from(isi, 'base64url').toString()) as { p: string; exp: number };
    if (o.exp < Date.now() || (o.p !== 'moderator' && o.p !== 'sekdes')) return null;
    return { peran: o.p as Peran, nama: namaPeran(o.p as Peran) };
  } catch { return null; }
}
export async function sesiSaatIni() { return bacaToken((await cookies()).get(COOKIE)?.value); }
