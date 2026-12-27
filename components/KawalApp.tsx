'use client';
import dynamic from 'next/dynamic';
import React, { useEffect, useRef, useState, type FormEvent } from 'react';
import gsap from 'gsap';
import { INFO } from '@/data/info';
import { AnimatePresence, MotionConfig, animate, motion, useInView, useReducedMotion } from 'motion/react';
import confetti from 'canvas-confetti';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { X, ThumbsUp, Users, Hammer, Search, Info, MessageCircle, Mail, Phone, MapPin, Share2, Map as IPeta, ListChecks as ILap, Activity, Megaphone, Bell as ILonceng } from 'lucide-react';
import { KATEGORI, SILA } from '@/data/mock';
import type { Audit, Jadwal, Laporan, Layers, View } from '@/types/kawal';

const Scene = dynamic(() => import('./KawalScene3D'), { ssr: false });
const WARNA = ['#D8F23C', '#18191B', '#FF8A6B'];
const burst = (el: HTMLElement) => { const r = el.getBoundingClientRect(); confetti({ particleCount: 40, spread: 70, startVelocity: 25, origin: { x: (r.left + r.width / 2) / innerWidth, y: (r.top + r.height / 2) / innerHeight }, colors: WARNA, disableForReducedMotion: true, zIndex: 100 }); };
const pesta = () => confetti({ particleCount: 90, spread: 100, origin: { y: 0.7 }, colors: WARNA, disableForReducedMotion: true, zIndex: 100 });
function Hitung({ n }: { n: number }) {
  const ref = useRef<HTMLElement>(null), lihat = useInView(ref, { once: true }), kurang = useReducedMotion();
  const [v, setV] = useState(0);
  useEffect(() => { if (!lihat) return; if (kurang) { setV(n); return; } const a = animate(0, n, { duration: 0.9, ease: 'easeOut', onUpdate: x => setV(Math.round(x)) }); return () => a.stop(); }, [lihat, n, kurang]);
  return <b ref={ref}>{v}</b>;
}
type TabInfo = 'kontak' | 'tentang' | 'privasi' | 'kredit';
const TAB_INFO: [TabInfo, string][] = [['kontak', 'Kontak'], ['tentang', 'Tentang'], ['privasi', 'Privasi'], ['kredit', 'Kredit']];
type Hal = 'peta' | 'laporan' | 'bakti' | 'progres' | 'lapor';
type Notif = { id: string; teks: string; waktu: string; baca: boolean };
type Srv = { laporan: Laporan[]; jadwal: Jadwal[]; audit: { id: string; laporan_id: string; status: string; catatan: string }[] };
const HAL: [Hal, string, typeof Hammer][] = [['peta', 'Peta', IPeta], ['laporan', 'Laporan', ILap], ['bakti', 'Bakti', Hammer], ['progres', 'Progres', Activity], ['lapor', 'Lapor', Megaphone]];
const NAV = [['peta', 'Peta'], ['laporan', 'Laporan'], ['bakti', 'Kerja Bakti'], ['progres', 'Progres'], ['lapor', 'Lapor']];
const jepit = (v: number) => Math.max(-6, Math.min(6, +v.toFixed(1)));
const mask = (s: string) => s.trim().split(/\s+/).map(w => w[0] + '***').join(' ');
const fuzzy = (q: string, t: string) => { let i = 0; const s = q.toLowerCase().replace(/\s/g, ''); for (const c of t.toLowerCase()) if (c === s[i]) i++; return i === s.length; };

export default function KawalApp() {
  const [data, setData] = useState<{ laporan: Laporan[]; jadwal: Jadwal[]; audit: Audit[] }>({ laporan: [], jadwal: [], audit: [] });
  const [muatan, setMuatan] = useState<'memuat' | 'ok' | 'lama' | 'gagal'>('memuat');
  const kunciLapor = useRef('');
  const LAPORAN = data.laporan, JADWAL = data.jadwal, AUDIT = data.audit;
  const [hal, setHal] = useState<Hal>('peta');
  const [notif, setNotif] = useState<Notif[]>([]);
  const [bukaNotif, setBukaNotif] = useState(false);
  const [toast, setToast] = useState('');
  const belum = notif.filter(n => !n.baca).length;
  const mulai = useRef(true);
  const buka = (h: Hal) => { if (h !== hal) history.pushState(null, '', '#' + h); setHal(h); window.scrollTo(0, 0); };
  const kirimNotif = (teks: string, id: string = crypto.randomUUID()) => setNotif(n => (n.some(x => x.id === id) ? n : [{ id, teks, waktu: new Date().toISOString(), baca: false }, ...n].slice(0, 30)));
  const pesan = (t: string, simpan = false) => { setToast(t); setTimeout(() => setToast(''), 4500); if (simpan) kirimNotif(t); };
  const tutupNotif = () => { setBukaNotif(false); setNotif(n => n.map(x => ({ ...x, baca: true }))); };
  const sinkron = (d: Srv) => {
    let lihat: string[] | null = null;
    try { lihat = JSON.parse(localStorage.getItem('kawal-seen') ?? 'null'); } catch {}
    const judul = (id: string) => d.laporan.find(l => l.id === id)?.judul ?? 'Laporan';
    if (lihat) {
      const l = lihat, baru = new Set(d.laporan.filter(x => !l.includes('l:' + x.id)).map(x => x.id));
      d.laporan.filter(x => baru.has(x.id)).forEach(x => kirimNotif('Laporan baru tayang: ' + x.judul, 'l:' + x.id));
      d.jadwal.filter(j => !l.includes('j:' + j.id)).forEach(j => kirimNotif('Jadwal kerja bakti baru: ' + j.judul, 'j:' + j.id));
      d.audit.filter(a => !l.includes('a:' + a.id) && !baru.has(a.laporan_id)).forEach(a => kirimNotif(judul(a.laporan_id) + ': status ' + a.status + '. ' + a.catatan, 'a:' + a.id));
    }
    try { localStorage.setItem('kawal-seen', JSON.stringify([...d.laporan.map(x => 'l:' + x.id), ...d.jadwal.map(x => 'j:' + x.id), ...d.audit.map(x => 'a:' + x.id)])); } catch {}
  };
  useEffect(() => {
    const baca = () => { const h = location.hash.slice(1); setHal((['peta', 'laporan', 'bakti', 'progres', 'lapor'].includes(h) ? h : 'peta') as Hal); };
    baca(); addEventListener('popstate', baca); return () => removeEventListener('popstate', baca);
  }, []);
  useEffect(() => { try { setNotif(JSON.parse(localStorage.getItem('kawal-notif') ?? '[]')); } catch {} }, []);
  useEffect(() => { if (mulai.current) { mulai.current = false; return; } try { localStorage.setItem('kawal-notif', JSON.stringify(notif)); } catch {} }, [notif]);
  const [tabInfo, setTabInfo] = useState<TabInfo>('kontak');
  const dlgInfo = useRef<HTMLDialogElement>(null);
  const waUtama = INFO.kontak.find(k => k.wa)?.wa ?? '';
  const bukaInfo = (t: TabInfo) => { setTabInfo(t); setBukaNotif(false); if (!dlgInfo.current?.open) dlgInfo.current?.showModal(); };
  const bagikan = async () => {
    const url = location.origin;
    try { if (navigator.share) { await navigator.share({ title: INFO.nama, text: 'Peta aksi warga dan kerja bakti', url }); return; } await navigator.clipboard.writeText(url); pesan('Tautan disalin.'); } catch {}
  };
  const muat = () => fetch('/api/kawal').then(r => (r.ok ? r.json() : Promise.reject())).then(d => { setData({ laporan: d.laporan, jadwal: d.jadwal, audit: d.audit }); sinkron(d); setMuatan(d.stale ? 'lama' : 'ok'); }).catch(() => setMuatan(m => (m === 'ok' || m === 'lama' ? 'lama' : 'gagal')));
  useEffect(() => { muat(); const t = setInterval(() => { if (document.visibilityState === 'visible') muat(); }, 60000); return () => clearInterval(t); }, []);
  const [view, setView] = useState<View>('3d');
  const [layers, setLayers] = useState<Layers>({ malam: false, banjir: true, akses: true, bakti: true });
  const [sel, setSel] = useState<string>();
  const [sup, setSup] = useState<string[]>([]);
  const [joined, setJoined] = useState<string[]>([]);
  const [pending, setPending] = useState<string[]>([]);
  const [f, setF] = useState({ q: '', kategori: '', status: '', sila: '' });
  const [env, setEnv] = useState({ small: false, reduced: false, webgl: true, checked: false });
  const [ready, setReady] = useState(false);
  const [titik, setTitik] = useState<{ x: number; z: number }>();
  const [memilih, setMemilih] = useState(false);
  const [usul, setUsul] = useState<Laporan>();
  const dlgUsul = useRef<HTMLDialogElement>(null);
  const [kunci, setKunci] = useState(0), [terlihat, setTerlihat] = useState(true), rugi = useRef(0);
  const hilang = () => { if (++rugi.current > 3) fail(); else setTimeout(() => setKunci(k => k + 1), 300); };
  useEffect(() => { const el = document.getElementById('peta'); if (!el) return; const o = new IntersectionObserver(([e]) => setTerlihat(e.isIntersecting)); o.observe(el); return () => o.disconnect(); }, []);
  const [fonts, setFonts] = useState(false);
  const [job, setJob] = useState<Jadwal>();
  const root = useRef<HTMLDivElement>(null), dlg = useRef<HTMLDialogElement>(null), scroll = useRef(0);

  useEffect(() => {
    const webgl = !!document.createElement('canvas').getContext('webgl2');
    setEnv({ small: innerWidth < 768, reduced: matchMedia('(prefers-reduced-motion: reduce)').matches, webgl, checked: true });
    try { setSup(JSON.parse(localStorage.getItem('dukungan') ?? '[]')); } catch {}
    document.fonts.ready.then(() => setFonts(true));
    const t = setTimeout(() => setReady(true), 4000);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    let mm: gsap.MatchMedia | undefined;
    const ctx = gsap.context(() => {
      mm = gsap.matchMedia();
      mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
        ScrollTrigger.create({ trigger: '#peta', start: 'top top', end: 'bottom top', onUpdate: s => { scroll.current = s.progress; } });
        gsap.to('.hero-copy', { yPercent: -30, opacity: 0.2, scrollTrigger: { trigger: '#peta', start: 'top top', end: 'bottom top', scrub: true } });
        gsap.utils.toArray<HTMLElement>('.reveal').forEach(el => gsap.from(el, { y: 24, opacity: 0, filter: 'blur(6px)', duration: 0.6, scrollTrigger: { trigger: el, start: 'top 85%' } }));
        return () => { scroll.current = 0; };
      });
    }, root);
    return () => { mm?.revert(); ctx.revert(); };
  }, []);

  const count = (l: Laporan) => l.dukungan_awal;
  const support = async (id: string, el?: HTMLElement) => {
    const r = await fetch('/api/submit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ aksi: 'dukungan', laporan_id: id }) }).catch(() => null);
    if (!r || !r.ok) { pesan((await r?.json().catch(() => null))?.error ?? 'Gagal mengirim dukungan, coba lagi.'); return; }
    pesan('Dukungan terkirim, terima kasih.', true); if (el) burst(el); setSup(s => { const next = [...new Set([...s, id])]; try { localStorage.setItem('dukungan', JSON.stringify(next)); } catch {} return next; });
    muat();
  };
  const list = LAPORAN.filter(l => (!f.kategori || l.kategori === f.kategori) && (!f.status || l.status === f.status) && (!f.sila || l.sila === Number(f.sila)) && fuzzy(f.q, `${l.lokasi} ${l.judul}`)).sort((a, b) => count(b) - count(a));
  const selected = LAPORAN.find(l => l.id === sel);
  const chart = KATEGORI.map(k => { const r = LAPORAN.filter(l => l.kategori === k); const n = (s: string) => r.filter(l => l.status === s).length; return { nama: k.split(/[ /]/)[0], Menunggu: n('menunggu'), Diproses: n('diproses'), Selesai: n('selesai') }; });
  const fail = () => { setEnv(e => ({ ...e, webgl: false })); setReady(true); };
  const flat = view === 'denah' || (env.checked && !env.webgl);
  const done = fonts && (ready || flat);
  const btnSupport = (l: Laporan) => <motion.button whileTap={{ scale: 0.9 }} className="btn" disabled={sup.includes(l.id)} onClick={e => support(l.id, e.currentTarget)}><motion.span key={sup.includes(l.id) ? 'y' : 'n'} animate={sup.includes(l.id) ? { scale: [1, 1.7, 1], rotate: [0, -25, 0] } : {}} className="inline-flex"><ThumbsUp size={18} aria-hidden /></motion.span>{sup.includes(l.id) ? 'Sudah didukung' : 'Saya Terdampak'} ({count(l)})</motion.button>;

  return <MotionConfig reducedMotion="user"><div ref={root} className="overflow-x-clip">
    <nav aria-label="Halaman" className="pill-bar fixed bottom-3 left-1/2 z-40 -translate-x-1/2 border-[3px] border-[#18191B] shadow-[4px_4px_0_#18191B]">
      {HAL.map(([id, t, Ikon]) => <button key={id} onClick={() => buka(id)} aria-current={hal === id ? 'page' : undefined} className="chip tab-bawah relative">{hal === id && <motion.span layoutId="tab-aktif" transition={{ type: 'spring', stiffness: 400, damping: 32 }} className="absolute inset-0 rounded-full bg-[var(--cocoa)]" />}<span className="relative z-10 flex flex-col items-center md:flex-row md:gap-2"><Ikon size={20} aria-hidden />{t}</span></button>)}
    </nav>
    <button onClick={() => (bukaNotif ? tutupNotif() : setBukaNotif(true))} aria-label={'Notifikasi, ' + belum + ' belum dibaca'} aria-expanded={bukaNotif} className="fixed right-3 top-3 z-40 grid size-12 place-items-center rounded-full border-[3px] border-[#18191B] bg-[var(--cream)] text-[var(--cocoa)] shadow-[3px_3px_0_#18191B]">
      <ILonceng size={22} aria-hidden />
      {belum > 0 && <span key={belum} className="badge absolute -right-2 -top-2 border-2 border-[#18191B] text-xs font-bold">{belum > 9 ? '9+' : belum}</span>}
    </button>
    {bukaNotif && <>
      <div className="fixed inset-0 z-[39]" onClick={tutupNotif} aria-hidden />
      <div role="dialog" aria-label="Notifikasi" onKeyDown={e => { if (e.key === 'Escape') tutupNotif(); }} className="card fixed right-3 top-[68px] z-50 max-h-[70svh] w-[min(92vw,22rem)] overflow-y-auto border-[3px] border-[#18191B] shadow-[6px_6px_0_#18191B]">
        <div className="mb-2 flex items-center justify-between"><h2 className="font-display text-2xl">Notifikasi</h2><button autoFocus className="grid size-11 place-items-center" aria-label="Tutup notifikasi" onClick={tutupNotif}><X size={18} /></button></div>
        {notif.length ? <ul>{notif.map(n => <li key={n.id} className="border-t border-[var(--line)] py-3">{!n.baca && <span className="badge-baru">Baru</span>}<p className={n.baca ? '' : 'font-bold'}>{n.teks}</p><time className="text-sm opacity-70">{new Date(n.waktu).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' })}</time></li>)}</ul> : <p>Belum ada pemberitahuan.</p>}
        {notif.length > 0 && <button className="chip mt-2" onClick={() => setNotif([])}>Kosongkan</button>}
      </div>
    </>}
    <button onClick={() => bukaInfo('kontak')} aria-label="Info, kontak, dan kredit" className="fixed right-3 top-[68px] z-40 grid size-12 place-items-center rounded-full border-[3px] border-[#18191B] bg-[var(--cream)] text-[var(--cocoa)] shadow-[3px_3px_0_#18191B]"><Info size={22} aria-hidden /></button>
    <dialog ref={dlgInfo} aria-label="Info KAWAL SEKITAR" onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close(); }} className="card info m-auto max-h-[85svh] w-[min(94vw,40rem)] overflow-hidden border-[3px] border-[#18191B] p-0 shadow-[8px_8px_0_#18191B]">
      <div className="flex items-center justify-between gap-2 border-b-[3px] border-[#18191B] bg-[var(--butter)] px-4 py-2">
        <h2 className="font-display text-2xl">{INFO.nama}</h2>
        <button className="grid size-11 place-items-center" aria-label="Tutup" onClick={() => dlgInfo.current?.close()}><X size={18} /></button>
      </div>
      <div role="tablist" aria-label="Info" className="chip-baris px-4 pt-3">{TAB_INFO.map(([id, t]) => <button key={id} role="tab" aria-selected={tabInfo === id} className="chip" onClick={() => setTabInfo(id)}>{t}</button>)}</div>
      <div role="tabpanel" className="info-isi max-h-[60svh] overflow-y-auto p-4">
        {tabInfo === 'kontak' && <div className="grid gap-3">
          {!INFO.kontak.length && <p>Kontak pengurus belum diisi.</p>}
          {INFO.kontak.map(k => <div key={k.nama} className="info-kotak">
            <p className="font-display text-2xl">{k.nama}</p>{k.peran && <p>{k.peran}</p>}
            <div className="mt-2 flex flex-wrap gap-2">
              {k.wa && <a className="btn" href={'https://wa.me/' + k.wa + '?text=' + encodeURIComponent('Halo, saya warga dari web KAWAL SEKITAR.')} target="_blank" rel="noopener noreferrer"><MessageCircle size={18} aria-hidden />WhatsApp</a>}
              {k.email && <a className="btn" href={'mailto:' + k.email}><Mail size={18} aria-hidden />Email</a>}
            </div>
            {k.email && <p className="mt-2 break-all text-sm">{k.email}</p>}
          </div>)}
          {INFO.jam && <p><b>Jam layanan:</b> {INFO.jam}</p>}
          {INFO.alamat && <p className="flex gap-2"><MapPin size={18} className="mt-0.5 shrink-0" aria-hidden /><span><b>Posko:</b> {INFO.alamat}{INFO.peta && <> · <a className="underline" href={INFO.peta} target="_blank" rel="noopener noreferrer">Buka peta</a></>}</span></p>}
          {INFO.darurat.length > 0 && <div className="info-kotak darurat"><p className="font-label mb-2">Keadaan darurat jangan menunggu verifikasi web</p><div className="flex flex-wrap gap-2">{INFO.darurat.map(([n, no]) => <a key={no} className="btn" href={'tel:' + no}><Phone size={18} aria-hidden />{n} {no}</a>)}</div></div>}
        </div>}
        {tabInfo === 'tentang' && <div className="grid gap-4">
          <p>{INFO.nama} adalah peta aksi warga untuk melaporkan masalah lingkungan, menentukan prioritas bersama, dan bergabung dalam kerja bakti.</p>
          <div><h3 className="font-display text-xl">Cara kerja</h3><ol><li>Lapor: isi form dan pilih titik di peta.</li><li>Verifikasi: pengurus memeriksa, laporan tayang setelah disetujui.</li><li>Gerak bersama: warga menekan Saya Terdampak atau mendaftar relawan kerja bakti.</li></ol></div>
          <div><h3 className="font-display text-xl">Aturan laporan</h3><ul><li>Tidak menyebarkan hoaks.</li><li>Tidak memuat unsur SARA.</li><li>Tidak menuduh orang atau lokasi tanpa bukti.</li><li>Tidak menulis data pribadi orang lain.</li></ul><p className="mt-1 text-sm">Laporan yang melanggar akan ditolak pengurus.</p></div>
          {INFO.pengelola && <p><b>Pengelola:</b> {INFO.pengelola}</p>}
        </div>}
        {tabInfo === 'privasi' && <div className="grid gap-3">
          <p>Kami menyimpan sedikit data untuk menjalankan laporan dan kerja bakti.</p>
          <ul><li>Laporan: judul, lokasi, ringkasan, titik peta, dan nama pelapor yang disamarkan.</li><li>Dukungan: kode acak yang dibuat dari alamat IP. Alamat IP-nya tidak disimpan di Sheets.</li><li>Relawan: nama dan nomor HP yang disamarkan.</li><li>Di perangkatmu: riwayat dukungan dan notifikasi, tersimpan di browser.</li></ul>
          <p>Data tidak terhapus otomatis. Pengurus menghapusnya secara manual.</p>
          <p><b>Minta hapus data:</b> {INFO.hapus}</p>
          <p className="text-sm">Data disimpan di Google Sheets pengurus, dengan salinan cadangan harian di Google Drive.</p>
        </div>}
        {tabInfo === 'kredit' && <div className="grid gap-4">
          <div><h3 className="font-display text-xl">Dibuat oleh</h3><ul>{INFO.pembuat.map(([n, p]) => <li key={n}><b>{n}</b>, {p}</li>)}</ul></div>
          <p><b>{INFO.kampus}</b>, {INFO.tahun}</p>
          {INFO.model3d && <p><b>Model 3D peta:</b> {INFO.model3d}</p>}
          {INFO.terimaKasih && <p><b>Terima kasih kepada:</b> {INFO.terimaKasih}</p>}
          <p className="text-sm">Dibangun dengan Next.js, React, Three.js, GSAP, Motion, Recharts, Google Sheets, dan Vercel.</p>
          {INFO.repo && <p><a className="underline" href={INFO.repo} target="_blank" rel="noopener noreferrer">Kode sumber</a></p>}
        </div>}
      </div>
    </dialog>
    {toast && <div role="status" className="card fixed bottom-[88px] left-1/2 z-50 w-[min(92vw,24rem)] -translate-x-1/2 border-[3px] border-[#18191B] shadow-[4px_4px_0_#18191B]">{toast}</div>}
    {muatan !== 'ok' && <div role="status" className="card fixed left-1/2 top-[132px] z-30 w-[min(92vw,22rem)] -translate-x-1/2 border-[3px] border-[#18191B]">{muatan === 'memuat' ? 'Memuat laporan…' : muatan === 'lama' ? 'Gagal memperbarui. Data yang tampil mungkin sudah lama.' : 'Data laporan tidak bisa dimuat.'}{muatan !== 'memuat' && <button className="chip ml-2" onClick={muat}>Coba lagi</button>}</div>}
    <div aria-hidden className={`loader ${done ? 'loader-out' : ''}`}><span className="font-display loader-text">Kawal Sekitar</span></div>

    <section id="peta" className={`relative h-[100svh] ${layers.malam && !flat ? 'night' : ''} ${hal === 'peta' ? '' : 'hidden'}`}>
      <div className="absolute inset-0">
        {flat && <svg viewBox="-7 -7 14 14" className="size-full" role="group" aria-label="Denah blok">
          <rect x="-6" y="-6" width="12" height="12" rx="0.4" fill="#F5F4EE" />
          {LAPORAN.map(l => <g key={l.id} role="button" tabIndex={0} aria-label={l.judul} className="cursor-pointer" onClick={() => setSel(l.id)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSel(l.id); } }}>
            <circle cx={l.grid_x} cy={l.grid_z} r="0.7" fill="#18191B" /><text x={l.grid_x} y={l.grid_z + 0.15} fontSize="0.45" textAnchor="middle" fill="#F5F4EE">{l.id}</text><text x={l.grid_x} y={l.grid_z + 1.15} fontSize="0.4" textAnchor="middle">{l.mendesak ? 'mendesak' : l.status}</text></g>)}
        </svg>}
        {env.checked && env.webgl && <div className={flat ? 'invisible absolute inset-0' : 'size-full'}><Scene key={kunci} aktif={terlihat} onLost={hilang} items={LAPORAN} layers={layers} view={view} selected={selected} onSelect={setSel} titik={titik} onPick={memilih ? (x, z) => { setTitik({ x: jepit(x), z: jepit(z) }); setMemilih(false); buka('lapor'); } : undefined} scroll={scroll} reduced={env.reduced} small={env.small} onReady={() => setReady(true)} onFail={fail} /></div>}
      </div>

      <header className="hero-copy hud-text pointer-events-none absolute left-4 top-4 z-10 max-w-xs">
        <p className="font-display text-lg md:text-2xl">Kawal Sekitar</p>
        <h1 className="font-display sr-only mt-3 text-4xl md:not-sr-only md:text-6xl">Lihat, dukung, bereskan bareng</h1>
        <p className="mt-2 hidden md:block">Peta masalah lingkungan dan jadwal kerja bakti warga.</p>
      </header>
      <div role="group" aria-label="Tampilan" className="pill-bar absolute left-1/2 top-[72px] z-10 -translate-x-1/2 md:top-4">
        {([['3d', 'Peta 3D'], ['sila', 'Lensa Pancasila']] as const).map(([v, t]) => <button key={v} className="chip" aria-pressed={view === v} onClick={() => setView(v)}>{t}</button>)}
      </div>
      <div className="absolute right-[68px] top-4 z-10 flex flex-col items-end gap-2">
        
        <svg viewBox="-9 -6 18 12" aria-hidden className="hidden w-44 rounded-2xl bg-[var(--paper)] md:block">{LAPORAN.map(l => <circle key={l.id} cx={l.grid_x} cy={l.grid_z} r={sel === l.id ? 0.7 : 0.35} fill="#18191B" stroke="#D8F23C" strokeWidth={sel === l.id ? 0.35 : 0} />)}</svg>
      </div>
      <details className="card absolute bottom-24 left-4 z-10 w-[228px] !p-3" open={env.checked && !env.small} key={String(env.small)}>
        <summary className="font-label min-h-11 cursor-pointer content-center">Lapisan peta</summary>
        {([['malam', 'Mode Malam'], ['banjir', 'Titik Banjir'], ['akses', 'Akses Disabilitas'], ['bakti', 'Kerja Bakti']] as const).map(([k, t]) => <button key={k} role="switch" aria-checked={layers[k]} className="row" onClick={() => setLayers(s => ({ ...s, [k]: !s[k] }))}>{t}<span className="track"><span className="knob" /></span></button>)}
      </details>
      
      {memilih && <div role="status" className="card absolute left-4 right-4 top-[124px] z-30 flex items-center justify-between gap-3 md:left-1/2 md:right-auto md:top-20 md:-translate-x-1/2"><span className="font-label">Ketuk lokasi di peta</span><button className="btn" onClick={() => setMemilih(false)}>Batal</button></div>}
      {selected && <motion.aside key={selected.id} initial={{ opacity: 0, y: 30, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 24 }} className="card absolute bottom-24 left-4 right-4 z-20 md:left-auto md:w-[268px]" aria-live="polite">
        <button className="absolute right-1 top-1 grid size-11 place-items-center" aria-label="Tutup detail" onClick={() => setSel(undefined)}><X size={18} /></button>
        <h2 className="font-display pr-8 text-2xl">{selected.judul}</h2><p className="my-2">{selected.ringkasan}</p>{btnSupport(selected)}
      </motion.aside>}
    </section>

    <main className={`mx-auto max-w-5xl px-4 pb-32 pt-20 ${hal === 'peta' ? 'hidden' : ''}`}>
      <section id="laporan" className={hal === 'laporan' ? 'halaman-masuk' : 'hidden'}><motion.h2 className="title" initial={{ opacity: 0, x: -30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ type: 'spring', stiffness: 220, damping: 18 }}>Laporan warga</motion.h2>
        <div className="filter-panel">
          <label className="filter-cari"><span className="sr-only">Cari lokasi</span><Search size={18} aria-hidden /><input className="input" placeholder="Cari lokasi atau judul" value={f.q} onChange={e => setF({ ...f, q: e.target.value })} /></label>
          <fieldset><legend>Status</legend><div className="chip-baris">{['', 'menunggu', 'diproses', 'selesai'].map(s => <button type="button" key={s} className="chip" aria-pressed={f.status === s} onClick={() => setF({ ...f, status: s })}>{s || 'Semua'}</button>)}</div></fieldset>
          <fieldset><legend>Sila</legend><div className="chip-baris">{['', '1', '2', '3', '4', '5'].map(s => <button type="button" key={s} className="chip bulat" title={s ? SILA[Number(s) - 1] : 'Semua'} aria-label={s ? 'Sila ' + s + ': ' + SILA[Number(s) - 1] : 'Semua sila'} aria-pressed={f.sila === s} onClick={() => setF({ ...f, sila: s })}>{s || 'Semua'}</button>)}</div></fieldset>
          <fieldset><legend>Kategori</legend><div className="chip-baris">{['', ...KATEGORI].map(k => <button type="button" key={k} className="chip" aria-pressed={f.kategori === k} onClick={() => setF({ ...f, kategori: k })}>{k || 'Semua'}</button>)}</div></fieldset>
          {(f.q || f.kategori || f.status || f.sila) && <button type="button" className="btn" onClick={() => setF({ q: '', kategori: '', status: '', sila: '' })}>Reset filter</button>}
        </div>
        <p className="font-label my-4" aria-live="polite">{list.length} laporan, diurutkan dari dukungan terbanyak</p>
        <ul className="kartu-grid"><AnimatePresence mode="popLayout">{list.map((l, i) => <motion.li key={l.id} layout initial={{ opacity: 0, y: 24, rotate: i % 2 ? 1.5 : -1.5 }} whileInView={{ opacity: 1, y: 0, rotate: 0 }} viewport={{ once: true, margin: '0px 0px -40px 0px' }} exit={{ opacity: 0, scale: 0.9 }} transition={{ type: 'spring', stiffness: 260, damping: 24, delay: (i % 6) * 0.05 }} whileHover={{ y: -4 }} className={'kartu ' + l.status}>
          <div className="kartu-kepala"><span>{l.mendesak && l.status !== 'selesai' ? 'Mendesak' : l.status}</span><span>Sila {l.sila}</span></div>
          <div className="kartu-isi"><h3 className="font-display text-3xl">{l.judul}</h3><p className="font-label">{l.lokasi}</p><p>{l.ringkasan}</p>{btnSupport(l)}{l.status !== 'selesai' && <button className="btn" onClick={() => { setUsul(l); dlgUsul.current?.showModal(); }}><Hammer size={18} aria-hidden />Usulkan kerja bakti</button>}</div>
        </motion.li>)}</AnimatePresence></ul>
        {!list.length && (muatan === 'ok' || muatan === 'lama') && <p className="py-6">Tidak ada laporan yang cocok. Kurangi filter atau ubah kata pencarian.</p>}
      </section>

      <section id="bakti" className={hal === 'bakti' ? 'halaman-masuk' : 'hidden'}><motion.h2 className="title" initial={{ opacity: 0, x: -30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ type: 'spring', stiffness: 220, damping: 18 }}>Agenda kerja bakti</motion.h2>
        <p className="mb-4">Gabung ke jadwal yang ada, atau usulkan kerja bakti baru lewat tombol di kartu laporan.</p>
        <div className="grid gap-4 md:grid-cols-2">{JADWAL.map((j, idx) => { const n = j.terisi_awal; return <motion.article key={j.id} initial={{ opacity: 0, x: idx % 2 ? 60 : -60 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ type: 'spring', stiffness: 200, damping: 22 }} className="card"><h3 className="font-display text-2xl">{j.judul}</h3><p>{new Date(j.tanggal).toLocaleDateString('id-ID', { dateStyle: 'full' })}</p><p>Alat: {j.alat}</p><div className="meter" role="img" aria-label={n + ' dari ' + j.kuota + ' relawan'}>{Array.from({ length: j.kuota }, (_, i) => <motion.i key={i} initial={{ scale: 0 }} whileInView={{ scale: 1 }} viewport={{ once: true }} transition={{ delay: i * 0.025, type: 'spring', stiffness: 400, damping: 18 }} className={i < n ? 'isi' : ''} />)}</div><p className="mb-2">{n} dari {j.kuota} relawan</p>
          <button className="btn" disabled={n >= j.kuota || joined.includes(j.id)} onClick={() => { setJob(j); dlg.current?.showModal(); }}><Users size={18} aria-hidden />{joined.includes(j.id) ? 'Sudah terdaftar' : n >= j.kuota ? 'Kuota penuh' : 'Gabung relawan'}</button></motion.article>; })}</div>
        <dialog ref={dlg} className="card m-auto w-[min(92vw,26rem)]" aria-label="Gabung relawan">
          <h3 className="font-display text-2xl">{job?.judul}</h3>
          <Form key={job?.id} fields={[['nama', 'Nama'], ['hp', 'Nomor HP']]} submit="Gabung relawan" onValid={async d => {
    if (!job) return;
    const r = await fetch('/api/submit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ aksi: 'relawan', jadwal_id: job.id, nama: d.nama, hp: d.hp }) }).catch(() => null);
    if (r?.ok) { setJoined(s => [...new Set([...s, job.id])]); muat(); dlg.current?.close(); pesan('Pendaftaran relawan berhasil: ' + job.judul, true); pesta(); }
    else return (await r?.json().catch(() => null))?.error ?? 'Gagal mendaftar, coba lagi.';
  }} />
          <button className="chip mt-2" onClick={() => dlg.current?.close()}>Batal</button>
        </dialog>
      </section>

      <dialog ref={dlgUsul} className="card usul m-auto w-[min(94vw,44rem)] overflow-hidden p-0" aria-label="Usulkan kerja bakti">
        <div className="grid md:grid-cols-[15rem_1fr]">
          <div className="usul-kiri">
            <Hammer size={34} aria-hidden />
            <h3 className="font-display text-3xl">Usulkan kerja bakti</h3>
            <p className="font-label">{usul?.judul}</p>
            <ul className="usul-aturan"><li>Maks. 2 usulan menunggu per perangkat</li><li>Tanggal dalam 90 hari ke depan</li><li>Tayang setelah diverifikasi pengurus</li></ul>
          </div>
          <div className="p-4">
            <Form key={usul?.id} kelas="grid-cols-2" lebar={{ alat: 'col-span-2', nama: 'col-span-2' }} fields={[['tanggal', 'Tanggal usulan'], ['kuota', 'Jumlah relawan'], ['alat', 'Alat atau bahan yang dibutuhkan'], ['nama', 'Nama pengusul']]} submit="Kirim usulan" onValid={async d => {
              if (!usul) return;
              const r = await fetch('/api/submit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ aksi: 'usul_bakti', laporan_id: usul.id, tanggal: d.tanggal, alat: d.alat, kuota: d.kuota, nama: d.nama }) }).catch(() => null);
              if (r?.ok) { dlgUsul.current?.close(); pesan('Usulan terkirim. Tayang di agenda setelah diverifikasi pengurus.', true); }
              else return (await r?.json().catch(() => null))?.error ?? 'Gagal mengirim usulan, coba lagi.';
            }} />
            <button className="chip mt-2" onClick={() => dlgUsul.current?.close()}>Batal</button>
          </div>
        </div>
      </dialog>
      <section id="progres" className={hal === 'progres' ? 'halaman-masuk' : 'hidden'}><motion.h2 className="title" initial={{ opacity: 0, x: -30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ type: 'spring', stiffness: 220, damping: 18 }}>Progres penanganan</motion.h2>
        <div className="ubin">{['menunggu', 'diproses', 'selesai'].map(st => <motion.button key={st} whileHover={{ y: -4, rotate: -1.5 }} whileTap={{ scale: 0.95 }} className={st} onClick={() => { setF({ q: '', kategori: '', sila: '', status: st }); buka('laporan'); }}><Hitung n={LAPORAN.filter(l => l.status === st).length} />Lihat yang {st}</motion.button>)}</div>
        <div className="h-72"><ResponsiveContainer><BarChart data={chart}>
          <defs><pattern id="garis" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#D8F23C" /><rect width="2" height="6" fill="#18191B" /></pattern></defs>
          <CartesianGrid vertical={false} /><XAxis dataKey="nama" /><YAxis allowDecimals={false} width={28} /><Tooltip /><Legend />
          <Bar dataKey="Menunggu" stackId="a" fill="#F5F4EE" stroke="#18191B" /><Bar dataKey="Diproses" stackId="a" fill="url(#garis)" stroke="#18191B" /><Bar dataKey="Selesai" stackId="a" fill="#18191B" />
        </BarChart></ResponsiveContainer></div>
        <div className="mt-7 overflow-hidden rounded-lg border-[3px] border-[#18191B] bg-white shadow-[6px_6px_0_#18191B]">
          <div className="flex items-center justify-between border-b-[3px] border-[#18191B] bg-[var(--butter)] px-4 py-3"><h3 className="font-display text-2xl">Kabar terbaru</h3><span className="font-label text-sm">{AUDIT.length} kabar</span></div>
          <ol tabIndex={0} aria-label="Daftar kabar penanganan" className="max-h-[24rem] overflow-y-auto overscroll-contain px-4">
            {AUDIT.map(a => <li key={a.id} className="flex gap-3 border-b border-[var(--line)] py-3 last:border-b-0">
              <span aria-hidden className={'mt-1.5 size-3 shrink-0 rounded-full border-2 border-[#18191B] ' + (a.status === 'selesai' ? 'bg-[#8EE08A]' : a.status === 'diproses' ? 'bg-[#7CC6FF]' : 'bg-[#FF8A6B]')} />
              <div className="min-w-0 break-words"><p className="font-bold">{LAPORAN.find(l => l.id === a.laporan_id)?.judul}</p><p>{a.catatan}</p><p className="mt-1 text-xs capitalize opacity-70">{a.status}, {new Date(a.created_at).toLocaleDateString('id-ID', { dateStyle: 'medium' })}, {a.aktor}</p></div>
            </li>)}
            {!AUDIT.length && <li className="py-6">Belum ada kabar penanganan.</li>}
          </ol>
        </div>
      </section>

      <section id="lapor" className={hal === 'lapor' ? 'halaman-masuk' : 'hidden'}><motion.h2 className="title" initial={{ opacity: 0, x: -30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ type: 'spring', stiffness: 220, damping: 18 }}>Lapor masalah</motion.h2>
        <p className="mb-3">Laporan tayang setelah diverifikasi pengurus.</p>
        <Form kelas="max-w-2xl" grup={[
          { judul: 'Masalahnya apa?', ket: 'Ceritakan singkat dan jelas.', kunci: ['judul', 'kategori', 'ringkasan', 'sila', 'urgensi'] },
          { judul: 'Di mana lokasinya?', ket: 'Ketuk denah, lalu tulis patokan tempatnya.', kunci: ['lokasi', 'x', 'z'], isi: <div className="col-span-2 grid gap-2">
          
          <svg viewBox="-7 -7 14 14" className="w-full rounded-lg border-[3px] border-[#18191B] bg-[#cfcbbd]" role="img" aria-label="Pratinjau titik laporan pada denah. Ketuk untuk memilih lokasi." onClick={e => { const r = e.currentTarget.getBoundingClientRect(); setTitik({ x: jepit(((e.clientX - r.left) / r.width) * 14 - 7), z: jepit(((e.clientY - r.top) / r.height) * 14 - 7) }); }}>
            {LAPORAN.map(l => <circle key={l.id} cx={l.grid_x} cy={l.grid_z} r="0.3" fill="#18191B" opacity=".5" />)}
            {titik && <g><motion.circle key={titik.x + ':' + titik.z} cx={titik.x} cy={titik.z} initial={{ r: 0.2, opacity: 0.9 }} animate={{ r: 2, opacity: 0 }} transition={{ duration: 0.9, ease: 'easeOut' }} fill="#D8F23C" /><circle cx={titik.x} cy={titik.z} r="0.9" fill="#D8F23C" stroke="#18191B" strokeWidth="0.15" /><circle cx={titik.x} cy={titik.z} r="0.25" fill="#18191B" /></g>}
          </svg>
          <p className="my-2">{titik ? 'Titik: X ' + titik.x + ', Z ' + titik.z : 'Belum ada titik. Ketuk denah di atas.'}</p>
          <button type="button" className="btn" onClick={() => { setMemilih(true); buka('peta'); }}>Pilih langsung di peta 3D</button>
        </div> },
          { judul: 'Siapa pelapornya?', ket: 'Nama disamarkan sebelum tampil.', kunci: ['nama'] },
        ]} lebar={{ judul: 'col-span-2', lokasi: 'col-span-2', ringkasan: 'col-span-2', kategori: 'col-span-2', nama: 'col-span-2' }} nilai={titik ? { x: String(titik.x), z: String(titik.z) } : undefined} onUbah={(k, v) => { if (k === 'x' || k === 'z') setTitik(t => ({ x: t?.x ?? 0, z: t?.z ?? 0, [k]: jepit(Number(v) || 0) })); }} fields={[['judul', 'Judul masalah'], ['lokasi', 'Lokasi'], ['ringkasan', 'Ringkasan'], ['kategori', 'Kategori'], ['sila', 'Sila'], ['urgensi', 'Urgensi'], ['nama', 'Nama pelapor'], ['x', 'Koordinat X (-6 sampai 6)'], ['z', 'Koordinat Z (-6 sampai 6)']]} submit="Kirim laporan" onValid={async d => {
    const r = await fetch('/api/submit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ aksi: 'lapor', judul: d.judul, lokasi: d.lokasi, ringkasan: d.ringkasan, nama: d.nama, kategori: d.kategori, sila: d.sila, urgensi: d.urgensi, grid_x: d.x, grid_z: d.z, idempotency_key: (kunciLapor.current ||= crypto.randomUUID()) }) }).catch(() => null);
    if (r?.ok) { kunciLapor.current = ''; setPending(p => [...p, d.judul + ' (oleh ' + mask(d.nama) + ')']); setTitik(undefined); pesan('Laporan terkirim: ' + d.judul + '. Menunggu verifikasi pengurus.', true); }
    else return (await r?.json().catch(() => null))?.error ?? 'Gagal mengirim, coba lagi.';
  }} />
        <ul aria-live="polite">{pending.map((p, i) => <li key={i} className="py-2">Menunggu verifikasi: {p}</li>)}</ul>
      </section>
    <footer className="footer-ringkas">
        <p><b>{INFO.nama}</b> · {INFO.kampus.split('|')[0].trim()} · {INFO.tahun}</p>
        <div className="flex flex-wrap gap-2">
          {waUtama && <a className="chip" href={'https://wa.me/' + waUtama} target="_blank" rel="noopener noreferrer"><MessageCircle size={16} aria-hidden />WhatsApp</a>}
          <button className="chip" onClick={() => bukaInfo('kontak')}>Kontak</button>
          <button className="chip" onClick={() => bukaInfo('kredit')}>Tentang dan kredit</button>
          <button className="chip" onClick={bagikan}><Share2 size={16} aria-hidden />Bagikan</button>
        </div>
      </footer>
    </main>
  </div></MotionConfig>;
}

const OPSI: Record<string, string[]> = { kategori: KATEGORI, sila: ['1', '2', '3', '4', '5'], urgensi: ['rendah', 'sedang', 'mendesak'] };
function Form({ grup, fields, submit, onValid, nilai, onUbah, kelas, lebar }: { grup?: { judul: string; ket: string; kunci: string[]; isi?: React.ReactNode }[]; kelas?: string; lebar?: Record<string, string>; fields: [string, string][]; submit: string; onValid: (d: Record<string, string>) => Promise<string | void>; nilai?: Record<string, string>; onUbah?: (k: string, v: string) => void }) {
  const ref = useRef<HTMLFormElement>(null);
  const nx = nilai?.x, nz = nilai?.z;
  useEffect(() => { const f = ref.current; if (!f) return; ([['x', nx], ['z', nz]] as const).forEach(([k, v]) => { const el = f.elements.namedItem(k); if (v !== undefined && el instanceof HTMLInputElement && document.activeElement !== el) el.value = v; }); }, [nx, nz]);
  const [err, setErr] = useState<Record<string, string>>({});
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState('');
  const send = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const d = Object.fromEntries(new FormData(form)) as Record<string, string>;
    if (d.website || sibuk) return;
    const bad: Record<string, string> = {};
    fields.forEach(([k, t]) => {
      const v = (d[k] ?? '').trim();
      if (!v) bad[k] = `${t} wajib diisi.`;
      else if (['judul', 'lokasi', 'ringkasan', 'nama', 'alat'].includes(k) && v.length < 3) bad[k] = `${t} minimal 3 karakter.`;
      else if (k === 'hp' && !/^(\+62|0)\d{8,13}$/.test(v)) bad[k] = 'Gunakan format 08xx atau +62.';
      else if ((k === 'x' || k === 'z') && !(Math.abs(Number(v)) <= 6)) bad[k] = 'Isi angka -6 sampai 6.';
      else if (k === 'tanggal' && v < new Date().toISOString().slice(0, 10)) bad[k] = 'Pilih hari ini atau setelahnya.';
      else if (k === 'kuota' && !(Number(v) >= 3 && Number(v) <= 100)) bad[k] = 'Isi angka 3 sampai 100.';
    });
    setErr(bad);
    if (!Object.keys(bad).length) { setSibuk(true); setGalat(''); onValid(d).then(g => { if (g) setGalat(g); else form.reset(); }).finally(() => setSibuk(false)); }
  };
  return <form ref={ref} noValidate onSubmit={send} className={'grid gap-3 ' + (kelas ?? 'max-w-md')}>
    <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px]" />
    {(() => {
      const satu = ([k, t]: [string, string], idx: number) => <motion.label key={k} className={lebar?.[k]} initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: idx * 0.04 }}>{t}{OPSI[k] ? <select name={k} defaultValue="" className="input" aria-invalid={!!err[k]}><option value="" disabled>Pilih</option>{OPSI[k].map(o => <option key={o} value={o}>{k === 'sila' ? o + '. ' + SILA[Number(o) - 1] : o}</option>)}</select> : k === 'ringkasan' ? <textarea name={k} rows={4} maxLength={500} className="input py-2" aria-invalid={!!err[k]} /> : <input name={k} type={k === 'tanggal' ? 'date' : k === 'kuota' ? 'number' : undefined} maxLength={k === 'ringkasan' ? 500 : k === 'nama' ? 60 : 100} className="input" aria-invalid={!!err[k]} onChange={e => onUbah?.(k, e.target.value)} />}{err[k] && <span role="alert" className="text-[#9b1c1c]">{err[k]}</span>}</motion.label>;
      if (!grup) return fields.map(satu);
      return grup.map((g, n) => <div key={g.judul} role="group" aria-labelledby={'grup-lapor-' + n} className="card [grid-column:1/-1]">
        <div className="mb-4 flex items-center gap-3 border-b-[3px] border-[#18191B] pb-3"><span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full border-[3px] border-[#18191B] bg-[var(--butter)] font-bold">{n + 1}</span><div><h3 id={'grup-lapor-' + n} className="font-display text-2xl">{g.judul}</h3><p className="text-sm opacity-70">{g.ket}</p></div></div>
        <div className="grid grid-cols-2 gap-3">{g.isi}{g.kunci.flatMap(key => fields.filter(f => f[0] === key)).map(satu)}</div>
      </div>);
    })()}
    {galat && <p role="alert" className="text-[#9b1c1c] [grid-column:1/-1]">{galat}</p>}
    <button className="btn justify-center [grid-column:1/-1]" disabled={sibuk}>{sibuk ? 'Mengirim...' : submit}</button>
  </form>;
}
