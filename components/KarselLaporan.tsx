'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ChevronLeft, ChevronRight, MapPin, Search, SlidersHorizontal } from 'lucide-react';
import type { Laporan } from '@/types/kawal';

type Saring = { q: string; kategori: string; status: string; sila: string };
type Props = { list: Laporan[]; f: Saring; setF: (f: Saring) => void; sila: readonly string[]; kategori: readonly string[]; siap: boolean; aksi: (l: Laporan) => ReactNode };
const bulat = 'chip size-12 shrink-0 justify-center !p-0 disabled:opacity-40';

export default function KarselLaporan({ list, f, setF, sila, kategori, siap, aksi }: Props) {
  const [buka, setBuka] = useState(false), [aktif, setAktif] = useState(0);
  const rel = useRef<HTMLUListElement>(null);
  const diam = useReducedMotion();
  const jumlah = [f.status, f.sila, f.kategori].filter(Boolean).length;
  const kunci = [f.q, f.status, f.sila, f.kategori].join('|');
  const kini = Math.min(aktif, Math.max(0, list.length - 1));

  useEffect(() => { setAktif(0); rel.current?.scrollTo({ left: 0 }); }, [kunci]);

  const gulir = () => {
    const el = rel.current; if (!el) return;
    const tengah = el.scrollLeft + el.clientWidth / 2;
    let dekat = 0, jarak = Infinity;
    Array.from(el.children).forEach((c, i) => { const k = c as HTMLElement, d = Math.abs(k.offsetLeft + k.offsetWidth / 2 - tengah); if (d < jarak) { jarak = d; dekat = i; } });
    setAktif(dekat);
  };
  const ke = (i: number) => {
    const el = rel.current, k = el?.children[i] as HTMLElement | undefined;
    if (el && k) el.scrollTo({ left: k.offsetLeft + k.offsetWidth / 2 - el.clientWidth / 2, behavior: diam ? 'auto' : 'smooth' });
  };

  return <div className="min-w-0 overflow-hidden rounded-3xl border border-[var(--line)] bg-white shadow-lg" style={{ gridColumn: '1 / -1' }}>
    <div className="flex gap-2 p-3">
      <label className="filter-cari min-w-0 flex-1"><span className="sr-only">Cari lokasi atau judul</span><Search size={18} aria-hidden /><input className="input !min-h-12" placeholder="Cari lokasi atau judul" value={f.q} onChange={e => setF({ ...f, q: e.target.value })} /></label>
      <button type="button" className={bulat + ' relative'} aria-label={'Filter' + (jumlah ? ', ' + jumlah + ' aktif' : '')} aria-expanded={buka} aria-controls="panel-filter" onClick={() => setBuka(!buka)}><SlidersHorizontal size={20} aria-hidden />{jumlah > 0 && <span className="badge absolute -right-1 -top-1">{jumlah}</span>}</button>
    </div>
    <AnimatePresence initial={false}>{buka && <motion.div id="panel-filter" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="grid gap-3 border-t border-[var(--line)] p-3 sm:grid-cols-2">
      <div role="group" aria-label="Status" className="flex flex-wrap gap-2 sm:col-span-2">{['', 'menunggu', 'diproses', 'selesai'].map(s => <button type="button" key={s} className="chip capitalize" aria-pressed={f.status === s} onClick={() => setF({ ...f, status: s })}>{s || 'Semua'}</button>)}</div>
      <label className="min-w-0 text-sm font-semibold">Sila<select className="input" value={f.sila} onChange={e => setF({ ...f, sila: e.target.value })}><option value="">Semua sila</option>{sila.map((s, i) => <option key={s} value={String(i + 1)}>{i + 1}. {s}</option>)}</select></label>
      <label className="min-w-0 text-sm font-semibold">Kategori<select className="input" value={f.kategori} onChange={e => setF({ ...f, kategori: e.target.value })}><option value="">Semua kategori</option>{kategori.map(k => <option key={k}>{k}</option>)}</select></label>
      {jumlah > 0 && <button type="button" className="chip justify-center sm:col-span-2" onClick={() => setF({ ...f, status: '', sila: '', kategori: '' })}>Reset filter</button>}
    </motion.div>}</AnimatePresence>

    <div className="border-t border-[var(--line)] bg-[var(--paper)]" style={{ containerType: 'inline-size' }} role="region" aria-roledescription="carousel" aria-label="Laporan warga">
      <ul ref={rel} onScroll={gulir} tabIndex={0} className="relative flex snap-x snap-mandatory gap-3 overflow-x-auto py-6 [scrollbar-width:none]" style={{ paddingInline: 'calc(50cqw - min(41cqw, 11rem))' }}>
        {list.map((l, i) => <motion.li key={l.id} initial={{ opacity: 0, y: 24 }} animate={{ opacity: i === kini ? 1 : 0.75, y: 0, scale: i === kini ? 1 : 0.92 }} whileHover={{ y: -6 }} transition={{ type: 'spring', stiffness: 260, damping: 26 }} className={'kartu shrink-0 snap-center rounded-2xl border border-[var(--line)] bg-white shadow-lg ' + l.status} style={{ width: 'min(82cqw, 22rem)' }}>
          <div className="kartu-kepala"><span>{l.mendesak && l.status !== 'selesai' ? 'Mendesak' : l.status}</span><span>Sila {l.sila}</span></div>
          <div className="kartu-isi min-w-0 break-words">
            <h3 className="font-display text-2xl">{l.judul}</h3>
            <p className="flex items-center gap-1 text-sm font-semibold"><MapPin size={16} aria-hidden />{l.lokasi}</p>
            <p className="line-clamp-4">{l.ringkasan}</p>
            <div className="mt-auto flex flex-wrap gap-2">{aksi(l)}</div>
          </div>
        </motion.li>)}
      </ul>
      {!list.length && siap && <p className="px-4 pb-6">Tidak ada laporan yang cocok. Kurangi filter atau ubah kata pencarian.</p>}
      {list.length > 0 && <div className="flex items-center gap-3 px-3 pb-4">
        <button type="button" className={bulat} aria-label="Laporan sebelumnya" disabled={kini === 0} onClick={() => ke(kini - 1)}><ChevronLeft size={20} aria-hidden /></button>
        <div className="flex-1 text-center">
          <p className="text-sm font-semibold tabular-nums" aria-live="polite">{kini + 1} dari {list.length} laporan</p>
          <div aria-hidden className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--line)]"><motion.div className="h-full origin-left bg-[var(--utama,#0F766E)]" initial={false} animate={{ scaleX: (kini + 1) / list.length }} /></div>
        </div>
        <button type="button" className={bulat} aria-label="Laporan berikutnya" disabled={kini >= list.length - 1} onClick={() => ke(kini + 1)}><ChevronRight size={20} aria-hidden /></button>
      </div>}
    </div>
  </div>;
}
