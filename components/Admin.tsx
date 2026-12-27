'use client';
import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Activity, Check, Clock, Hammer, ListChecks, LogOut, MapPin, Search, X } from 'lucide-react';

type Peran = 'moderator' | 'sekdes';
type Baris = Record<string, string | number | undefined>;
type Objek = 'laporan' | 'jadwal';
type Tampil = 'ringkasan' | 'antrean' | 'penanganan' | 'aktivitas';
interface Data { sesi: { peran: Peran; nama: string }; laporan: Baris[]; jadwal: Baris[]; audit: Baris[]; log: Baris[] }
type Kirim = (b: Record<string, unknown>) => Promise<boolean>;

const MENU: [Tampil, string, typeof Hammer][] = [['ringkasan', 'Ringkasan', Activity], ['antrean', 'Antrean', ListChecks], ['penanganan', 'Penanganan', Hammer], ['aktivitas', 'Aktivitas', Clock]];
const s = (v: unknown) => String(v ?? '');
const waktu = (v: unknown) => { const d = new Date(s(v)); return isNaN(+d) ? s(v) : d.toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }); };
const WARNA: Record<string, string> = { menunggu: 'bg-amber-100 text-amber-900 ring-amber-400', diproses: 'bg-sky-100 text-sky-900 ring-sky-400', selesai: 'bg-emerald-100 text-emerald-900 ring-emerald-400', mendesak: 'bg-rose-100 text-rose-900 ring-rose-400', netral: 'bg-slate-100 text-slate-700 ring-slate-300' };
const IKON: Record<string, string> = { menunggu: '○', diproses: '◐', selesai: '●', mendesak: '▲' };
const fokus = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2';
const tombol = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition disabled:opacity-50 ' + fokus;
const isian = 'mt-1 block min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 ' + fokus;

async function panggil(body?: unknown) {
  const r = await fetch('/api/admin', body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : { cache: 'no-store' });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error ?? 'Terjadi kesalahan, coba lagi.'), { status: r.status });
  return j;
}
function Lencana({ k, children }: { k: string; children: ReactNode }) {
  return <span className={'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ' + (WARNA[k] ?? WARNA.netral)}><span aria-hidden>{IKON[k]}</span>{children}</span>;
}

export default function Admin() {
  const [mode, setMode] = useState<'memuat' | 'masuk' | 'ok' | 'error'>('memuat');
  const [d, setD] = useState<Data>();
  const [tampil, setTampil] = useState<Tampil>('ringkasan');
  const [toast, setToast] = useState<{ t: string; ok: boolean }>();
  const muat = useCallback(async () => {
    try { setD(await panggil()); setMode('ok'); } catch (e) { setMode((e as { status?: number }).status === 401 ? 'masuk' : 'error'); }
  }, []);
  useEffect(() => { muat(); }, [muat]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(undefined), 4500); return () => clearTimeout(t); }, [toast]);
  const kirim: Kirim = async b => {
    try { await panggil(b); setToast({ t: 'Tersimpan.', ok: true }); await muat(); return true; }
    catch (e) { setToast({ t: (e as Error).message, ok: false }); if ((e as { status?: number }).status === 401) setMode('masuk'); return false; }
  };

  if (mode === 'memuat') return <div className="grid min-h-svh place-items-center bg-slate-50 text-slate-600" role="status">Memuat…</div>;
  if (mode === 'error') return <div className="grid min-h-svh place-items-center bg-slate-50 p-6 text-center"><div><p className="font-semibold text-slate-900">Data admin tidak bisa dimuat.</p><p className="mt-1 text-sm text-slate-600">Periksa koneksi, lalu coba lagi.</p><button className={tombol + ' mt-4 bg-indigo-600 text-white hover:bg-indigo-700'} onClick={() => { setMode('memuat'); muat(); }}>Coba lagi</button></div></div>;
  if (mode === 'masuk' || !d) return <Masuk onSukses={() => { setMode('memuat'); muat(); }} />;

  const peran = d.sesi.peran;
  const pending = (r: Baris) => r.status_moderasi === 'pending';
  const butuh = (r: Baris) => pending(r) && (peran === 'moderator' ? !r.rekomendasi : r.rekomendasi === 'setuju');
  const tugas = d.laporan.filter(butuh).length + d.jadwal.filter(butuh).length;
  const keluar = async () => { await panggil({ aksi: 'keluar' }).catch(() => {}); setD(undefined); setMode('masuk'); };

  return <div className="min-h-svh bg-slate-50 text-slate-900 lg:grid lg:grid-cols-[15rem_1fr]">
    <aside className="hidden flex-col bg-slate-900 p-4 text-slate-200 lg:flex">
      <p className="px-2 pt-2 text-lg font-bold tracking-tight text-white">KAWAL SEKITAR</p><p className="px-2 text-xs text-slate-400">Panel pengurus</p>
      <nav aria-label="Menu admin" className="mt-6 grid gap-1">{MENU.map(([id, t, Ikon]) => <button key={id} onClick={() => setTampil(id)} aria-current={tampil === id ? 'page' : undefined} className={'flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium ' + fokus + (tampil === id ? ' bg-indigo-600 text-white' : ' hover:bg-slate-800')}><Ikon size={18} aria-hidden />{t}{id === 'antrean' && tugas > 0 && <span className="ml-auto rounded-full bg-amber-400 px-2 text-xs font-bold text-slate-900">{tugas}</span>}</button>)}</nav>
      <div className="mt-auto rounded-xl bg-slate-800 p-3 text-sm"><p className="font-semibold text-white">{d.sesi.nama}</p><p className="text-slate-400">{peran === 'moderator' ? 'Moderator' : 'Sekretaris Desa'}</p><button onClick={keluar} className={tombol + ' mt-3 w-full bg-slate-700 text-white hover:bg-slate-600'}><LogOut size={16} aria-hidden />Keluar</button></div>
    </aside>
    <div className="min-w-0 pb-24 lg:pb-8">
      <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur lg:px-8">
        <h1 className="text-lg font-bold">{MENU.find(m => m[0] === tampil)?.[1]}</h1>
        <div className="flex items-center gap-2 lg:hidden"><span className="text-sm text-slate-600">{d.sesi.nama}</span><button onClick={keluar} aria-label="Keluar" className={'grid size-11 place-items-center rounded-lg text-slate-600 hover:bg-slate-100 ' + fokus}><LogOut size={18} aria-hidden /></button></div>
        <p className="hidden text-sm text-slate-500 lg:block">{tugas > 0 ? tugas + ' menunggu tindakan Anda' : 'Tidak ada tugas tertunda'}</p>
      </header>
      <main className="mx-auto max-w-5xl p-4 lg:p-8">
        {tampil === 'ringkasan' && <Ringkasan d={d} tugas={tugas} buka={setTampil} />}
        {tampil === 'antrean' && <Antrean d={d} butuh={butuh} kirim={kirim} />}
        {tampil === 'penanganan' && <Penanganan d={d} kirim={kirim} />}
        {tampil === 'aktivitas' && <Aktivitas d={d} />}
      </main>
    </div>
    <nav aria-label="Menu admin" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-slate-200 bg-white lg:hidden">{MENU.map(([id, t, Ikon]) => <button key={id} onClick={() => setTampil(id)} aria-current={tampil === id ? 'page' : undefined} className={'relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium ' + fokus + (tampil === id ? ' text-indigo-700' : ' text-slate-500')}><Ikon size={20} aria-hidden />{t}{id === 'antrean' && tugas > 0 && <span className="absolute right-[22%] top-1 rounded-full bg-amber-400 px-1.5 text-[10px] font-bold text-slate-900">{tugas}</span>}</button>)}</nav>
    {toast && <div role="status" className={'fixed bottom-20 left-1/2 z-40 w-[min(92vw,24rem)] -translate-x-1/2 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg lg:bottom-6 ' + (toast.ok ? 'bg-emerald-700' : 'bg-rose-700')}>{toast.t}</div>}
  </div>;
}

function Masuk({ onSukses }: { onSukses: () => void }) {
  const [peran, setPeran] = useState<Peran>('moderator');
  const [err, setErr] = useState(''), [sibuk, setSibuk] = useState(false);
  const kirim = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setSibuk(true); setErr('');
    try { await panggil({ aksi: 'masuk', peran, sandi: new FormData(e.currentTarget).get('sandi') }); onSukses(); }
    catch (x) { setErr((x as Error).message); setSibuk(false); }
  };
  return <div className="grid min-h-svh place-items-center bg-slate-900 p-4">
    <form onSubmit={kirim} className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
      <p className="text-xs font-semibold uppercase tracking-widest text-indigo-600">Kawal Sekitar</p>
      <h1 className="mt-1 text-2xl font-bold text-slate-900">Masuk pengurus</h1>
      <fieldset className="mt-5"><legend className="text-sm font-medium text-slate-700">Peran</legend>
        <div className="mt-2 grid grid-cols-2 gap-2">{([['moderator', 'Moderator', 'Memverifikasi'], ['sekdes', 'Sekdes', 'Menyetujui']] as const).map(([v, t, ket]) => <label key={v} className={'cursor-pointer rounded-xl border-2 p-3 text-sm has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-indigo-600 ' + (peran === v ? 'border-indigo-600 bg-indigo-50' : 'border-slate-200')}><input type="radio" name="peran" value={v} checked={peran === v} onChange={() => setPeran(v)} className="sr-only" /><span className="block font-semibold text-slate-900">{t}</span><span className="text-slate-500">{ket}</span></label>)}</div>
      </fieldset>
      <label className="mt-4 block text-sm font-medium text-slate-700">Kata sandi<input name="sandi" type="password" required autoComplete="current-password" className={isian} /></label>
      {err && <p role="alert" className="mt-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{err}</p>}
      <button disabled={sibuk} className={tombol + ' mt-5 w-full bg-indigo-600 text-white hover:bg-indigo-700'}>{sibuk ? 'Memeriksa…' : 'Masuk'}</button>
    </form>
  </div>;
}

function Ringkasan({ d, tugas, buka }: { d: Data; tugas: number; buka: (t: Tampil) => void }) {
  const tayang = d.laporan.filter(r => r.status_moderasi === 'approved');
  const n = (st: string) => tayang.filter(r => r.status_penanganan === st).length;
  const baru = d.laporan.filter(r => r.status_moderasi === 'pending' && !r.rekomendasi).length + d.jadwal.filter(r => r.status_moderasi === 'pending' && !r.rekomendasi).length;
  const sekdes = d.laporan.filter(r => r.status_moderasi === 'pending' && r.rekomendasi === 'setuju').length + d.jadwal.filter(r => r.status_moderasi === 'pending' && r.rekomendasi === 'setuju').length;
  const kat = Object.entries(tayang.reduce<Record<string, number>>((a, r) => { a[s(r.kategori)] = (a[s(r.kategori)] ?? 0) + 1; return a; }, {})).sort((a, b) => b[1] - a[1]);
  const total = Math.max(1, tayang.length);
  const Stat = ({ t, v, ket, sorot }: { t: string; v: number; ket: string; sorot?: boolean }) => <div className={'rounded-2xl border bg-white p-4 shadow-sm ' + (sorot ? 'border-indigo-500 ring-2 ring-indigo-200' : 'border-slate-200')}><p className="text-sm text-slate-500">{t}</p><p className="mt-1 text-3xl font-bold tabular-nums">{v}</p><p className="mt-1 text-xs text-slate-500">{ket}</p></div>;
  return <div className="grid gap-6">
    {tugas > 0 && <button onClick={() => buka('antrean')} className={'flex min-h-14 items-center justify-between rounded-2xl bg-indigo-600 px-5 text-left text-white shadow-sm hover:bg-indigo-700 ' + fokus}><span><b>{tugas} item</b> menunggu tindakan Anda</span><span aria-hidden>Buka antrean →</span></button>}
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Stat t="Perlu diverifikasi" v={baru} ket="Giliran moderator" sorot={d.sesi.peran === 'moderator' && baru > 0} />
      <Stat t="Menunggu Sekdes" v={sekdes} ket="Sudah direkomendasikan" sorot={d.sesi.peran === 'sekdes' && sekdes > 0} />
      <Stat t="Laporan tayang" v={tayang.length} ket="Terlihat warga" />
      <Stat t="Selesai" v={n('selesai')} ket={Math.round((n('selesai') / total) * 100) + '% dari yang tayang'} />
    </div>
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><h2 className="font-semibold">Rasio penanganan</h2>
      <div className="mt-3 flex h-4 overflow-hidden rounded-full bg-slate-100" role="img" aria-label={'Menunggu ' + n('menunggu') + ', diproses ' + n('diproses') + ', selesai ' + n('selesai')}><div className="bg-amber-400" style={{ width: (n('menunggu') / total) * 100 + '%' }} /><div className="bg-sky-500" style={{ width: (n('diproses') / total) * 100 + '%' }} /><div className="bg-emerald-500" style={{ width: (n('selesai') / total) * 100 + '%' }} /></div>
      <p className="mt-2 flex flex-wrap gap-x-4 text-sm text-slate-600"><span>○ Menunggu {n('menunggu')}</span><span>◐ Diproses {n('diproses')}</span><span>● Selesai {n('selesai')}</span></p></section>
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><h2 className="font-semibold">Per kategori</h2>{kat.length ? <ul className="mt-3 grid gap-3">{kat.map(([k, v]) => <li key={k}><div className="flex justify-between text-sm"><span>{k}</span><b className="tabular-nums">{v}</b></div><div className="mt-1 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-indigo-500" style={{ width: (v / total) * 100 + '%' }} /></div></li>)}</ul> : <p className="mt-3 text-sm text-slate-500">Belum ada laporan tayang.</p>}</section>
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><h2 className="font-semibold">Aktivitas terbaru</h2>{d.log.length ? <ul className="mt-3 grid gap-3 text-sm">{d.log.slice(0, 5).map(l => <li key={s(l.id)}><b>{s(l.aktor)}</b> {s(l.aksi)} <span className="text-slate-500">{s(l.objek_id)}</span><br /><span className="text-xs text-slate-500">{waktu(l.created_at)}</span></li>)}</ul> : <p className="mt-3 text-sm text-slate-500">Belum ada aktivitas.</p>}</section>
    </div>
  </div>;
}

function Antrean({ d, butuh, kirim }: { d: Data; butuh: (r: Baris) => boolean; kirim: Kirim }) {
  const [jenis, setJenis] = useState<Objek>('laporan'), [cari, setCari] = useState('');
  const peran = d.sesi.peran;
  const daftar = useMemo(() => (jenis === 'laporan' ? d.laporan : d.jadwal).filter(butuh).filter(r => (s(r.judul) + s(r.lokasi) + s(r.ringkasan)).toLowerCase().includes(cari.toLowerCase())).reverse(), [d, jenis, cari, butuh]);
  const jml = (o: Objek) => (o === 'laporan' ? d.laporan : d.jadwal).filter(butuh).length;
  return <div className="grid gap-4">
    <div className="flex flex-wrap items-center gap-3">
      <div role="group" aria-label="Jenis antrean" className="inline-flex rounded-xl bg-slate-200 p-1">{([['laporan', 'Laporan'], ['jadwal', 'Usulan kerja bakti']] as const).map(([v, t]) => <button key={v} aria-pressed={jenis === v} onClick={() => setJenis(v)} className={'min-h-10 rounded-lg px-4 text-sm font-semibold ' + fokus + (jenis === v ? ' bg-white shadow-sm' : ' text-slate-600')}>{t} ({jml(v)})</button>)}</div>
      <label className="relative min-w-48 flex-1"><span className="sr-only">Cari di antrean</span><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden /><input value={cari} onChange={e => setCari(e.target.value)} placeholder="Cari judul atau lokasi" className={isian + ' !mt-0 pl-9'} /></label>
    </div>
    <p className="text-sm text-slate-600">{peran === 'moderator' ? 'Periksa isi, lalu rekomendasikan ke Sekdes atau tolak jika spam, hoaks, atau melanggar aturan.' : 'Hanya item yang sudah direkomendasikan moderator yang tampil di sini.'}</p>
    {daftar.length ? <ul className="grid gap-4">{daftar.map(r => <li key={s(r.id)}><Kartu b={r} objek={jenis} peran={peran} kirim={kirim} /></li>)}</ul> : <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">Antrean kosong. Tidak ada yang perlu Anda tindak lanjuti.</p>}
  </div>;
}

function Kartu({ b, objek, peran, kirim }: { b: Baris; objek: Objek; peran: Peran; kirim: Kirim }) {
  const [mode, setMode] = useState<'' | 'ya' | 'tolak'>(''), [teks, setTeks] = useState(''), [sibuk, setSibuk] = useState(false), [salah, setSalah] = useState(false);
  const tolak = mode === 'tolak';
  const proses = async (e: FormEvent) => {
    e.preventDefault();
    if (tolak && teks.trim().length < 5) { setSalah(true); return; }
    setSibuk(true);
    const base = { objek, id: s(b.id) };
    const ok = await kirim(peran === 'moderator' ? { aksi: 'rekomendasi', ...base, keputusan: tolak ? 'tolak' : 'setuju', catatan: teks } : { aksi: 'putuskan', ...base, keputusan: tolak ? 'tolak' : 'setujui', alasan: teks });
    if (!ok) setSibuk(false);
  };
  return <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:p-5">
    <div className="flex flex-wrap items-center gap-2">
      {objek === 'laporan' ? <><Lencana k="netral">{s(b.kategori)}</Lencana><Lencana k="netral">Sila {s(b.sila)}</Lencana>{b.urgensi === 'mendesak' && <Lencana k="mendesak">Mendesak</Lencana>}</> : <Lencana k="netral">Usulan kerja bakti</Lencana>}
      <span className="ml-auto text-xs text-slate-500">{objek === 'laporan' ? waktu(b.created_at) : ''}</span>
    </div>
    <h2 className="mt-2 text-lg font-semibold">{s(b.judul)}</h2>
    {objek === 'laporan' ? <><p className="mt-1 flex items-center gap-1 text-sm text-slate-600"><MapPin size={14} aria-hidden />{s(b.lokasi)} · titik {s(b.grid_x)}, {s(b.grid_z)}</p><p className="mt-2 text-sm leading-relaxed">{s(b.ringkasan)}</p><p className="mt-2 text-xs text-slate-500">Pelapor: {s(b.pelapor)}</p></>
      : <dl className="mt-2 grid gap-1 text-sm sm:grid-cols-3"><div><dt className="text-slate-500">Tanggal</dt><dd className="font-medium">{s(b.tanggal)}</dd></div><div><dt className="text-slate-500">Kebutuhan relawan</dt><dd className="font-medium">{s(b.kuota)} orang</dd></div><div><dt className="text-slate-500">Alat atau bahan</dt><dd className="font-medium">{s(b.alat)}</dd></div></dl>}
    {peran === 'sekdes' && b.catatan_moderator && <p className="mt-3 rounded-lg bg-indigo-50 p-3 text-sm text-indigo-900"><b>Catatan moderator:</b> {s(b.catatan_moderator)}</p>}
    {mode === '' ? <div className="mt-4 flex flex-wrap gap-2">
      <button onClick={() => setMode('ya')} className={tombol + ' bg-indigo-600 text-white hover:bg-indigo-700'}><Check size={16} aria-hidden />{peran === 'moderator' ? 'Rekomendasikan ke Sekdes' : 'Setujui dan tayangkan'}</button>
      <button onClick={() => setMode('tolak')} className={tombol + ' border border-rose-300 text-rose-700 hover:bg-rose-50'}><X size={16} aria-hidden />Tolak</button>
    </div> : <form onSubmit={proses} className="mt-4 grid gap-3 rounded-xl bg-slate-50 p-3">
      <label className="text-sm font-medium">{tolak ? 'Alasan penolakan (wajib, minimal 5 karakter)' : peran === 'moderator' ? 'Catatan untuk Sekdes (opsional)' : 'Catatan persetujuan (opsional)'}<textarea value={teks} onChange={e => { setTeks(e.target.value); setSalah(false); }} maxLength={300} rows={2} aria-invalid={salah} className={isian + ' py-2'} /></label>
      {salah && <p role="alert" className="text-sm text-rose-700">Tuliskan alasan penolakan, minimal 5 karakter.</p>}
      <div className="flex flex-wrap gap-2"><button disabled={sibuk} className={tombol + (tolak ? ' bg-rose-600 text-white hover:bg-rose-700' : ' bg-indigo-600 text-white hover:bg-indigo-700')}>{sibuk ? 'Menyimpan…' : tolak ? 'Konfirmasi tolak' : peran === 'moderator' ? 'Kirim rekomendasi' : 'Setujui sekarang'}</button><button type="button" onClick={() => { setMode(''); setTeks(''); setSalah(false); }} className={tombol + ' text-slate-700 hover:bg-slate-200'}>Batal</button></div>
    </form>}
  </article>;
}

function Penanganan({ d, kirim }: { d: Data; kirim: Kirim }) {
  const [cari, setCari] = useState('');
  const tayang = d.laporan.filter(r => r.status_moderasi === 'approved' && (s(r.judul) + s(r.lokasi)).toLowerCase().includes(cari.toLowerCase())).reverse();
  return <div className="grid gap-4">
    <label className="relative block"><span className="sr-only">Cari laporan tayang</span><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden /><input value={cari} onChange={e => setCari(e.target.value)} placeholder="Cari laporan tayang" className={isian + ' !mt-0 pl-9'} /></label>
    <p className="text-sm text-slate-600">Perubahan status langsung tampil di web dan masuk ke linimasa progres publik. Tulis catatan yang jelas untuk warga.</p>
    {tayang.length ? <ul className="grid gap-4">{tayang.map(r => <li key={s(r.id)}><Ubah r={r} kirim={kirim} /></li>)}</ul> : <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">Belum ada laporan yang tayang.</p>}
  </div>;
}
function Ubah({ r, kirim }: { r: Baris; kirim: Kirim }) {
  const [st, setSt] = useState(s(r.status_penanganan)), [cat, setCat] = useState(''), [alat, setAlat] = useState(''), [sibuk, setSibuk] = useState(false);
  const simpan = async (e: FormEvent) => { e.preventDefault(); setSibuk(true); if (await kirim({ aksi: 'status', id: s(r.id), status: st, catatan: cat, alat })) { setCat(''); setAlat(''); } setSibuk(false); };
  return <form onSubmit={simpan} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:p-5">
    <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">{s(r.judul)}</h2><Lencana k={s(r.status_penanganan)}>{s(r.status_penanganan)}</Lencana></div>
    <p className="text-sm text-slate-600">{s(r.lokasi)} · {s(r.kategori)}</p>
    <div className="mt-3 grid gap-3 lg:grid-cols-[10rem_1fr_1fr_auto] lg:items-end">
      <label className="text-sm font-medium">Status baru<select value={st} onChange={e => setSt(e.target.value)} className={isian}><option value="menunggu">Menunggu</option><option value="diproses">Diproses</option><option value="selesai">Selesai</option></select></label>
      <label className="text-sm font-medium">Catatan untuk warga<input value={cat} onChange={e => setCat(e.target.value)} maxLength={300} required minLength={3} className={isian} /></label>
      <label className="text-sm font-medium">Alat atau bahan (opsional)<input value={alat} onChange={e => setAlat(e.target.value)} maxLength={200} className={isian} /></label>
      <button disabled={sibuk || st === s(r.status_penanganan)} className={tombol + ' bg-indigo-600 text-white hover:bg-indigo-700'}>{sibuk ? 'Menyimpan…' : 'Simpan'}</button>
    </div>
  </form>;
}

function Aktivitas({ d }: { d: Data }) {
  return <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:p-6"><h2 className="font-semibold">Riwayat keputusan pengurus</h2><p className="text-sm text-slate-500">Catatan internal. Tidak tampil ke warga.</p>
    {d.log.length ? <ol className="mt-4 grid gap-0">{d.log.map(l => <li key={s(l.id)} className="border-l-2 border-indigo-200 pb-4 pl-4"><p className="text-sm"><b>{s(l.aktor)}</b> <span className="text-slate-500">({s(l.peran)})</span> · {s(l.aksi)} · <span className="font-mono text-xs">{s(l.objek_id)}</span></p>{l.catatan && <p className="text-sm text-slate-700">“{s(l.catatan)}”</p>}<p className="text-xs text-slate-500">{waktu(l.created_at)}</p></li>)}</ol> : <p className="mt-4 text-sm text-slate-500">Belum ada aktivitas.</p>}
  </section>;
}
