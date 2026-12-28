'use client';
import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, CircleHelp, X } from 'lucide-react';

const LANGKAH = [
  ['Jelajahi peta', 'Ketuk titik di peta untuk melihat laporan. Atur lapisan peta di kiri bawah, dan zoom atau putar lewat tombol pengaturan di kanan.'],
  ['Lihat laporan', 'Geser kartu atau tekan panah. Beri dukungan, atau usulkan kerja bakti.'],
  ['Saring laporan', 'Ketik di kolom cari, atau tekan ikon filter untuk memilih status, sila, dan kategori.'],
  ['Ikut kerja bakti', 'Buka menu Bakti, pilih jadwal, lalu tekan Gabung relawan.'],
  ['Pantau progres', 'Lihat jumlah laporan per status dan gulir Kabar terbaru.'],
  ['Lapor: masalahnya', 'Buka menu Lapor. Isi judul, kategori, ringkasan, sila, dan urgensi.'],
  ['Lapor: lokasinya', 'Ketuk denah atau pilih di peta 3D, lalu tulis patokan lokasi.'],
  ['Kirim laporan', 'Isi nama, lalu tekan Kirim laporan. Laporan tampil setelah disetujui pengurus.'],
];
const tombol = 'chip min-h-11 justify-center gap-1 disabled:opacity-40';

export default function Panduan() {
  const dlg = useRef<HTMLDialogElement>(null);
  const [i, setI] = useState(0);
  const [judul, isi] = LANGKAH[i];
  return <>
    <button type="button" className="chip" onClick={() => { setI(0); dlg.current?.showModal(); }}><CircleHelp size={16} aria-hidden />Cara pakai</button>
    <dialog ref={dlg} aria-labelledby="judul-panduan" className="m-auto max-h-[92svh] w-[min(94vw,26rem)] overflow-y-auto rounded-3xl bg-white p-4 text-[var(--cocoa)] shadow-lg">
      <div className="flex items-start justify-between gap-3">
        <div><p className="text-sm font-semibold opacity-70">Langkah {i + 1} dari {LANGKAH.length}</p><h2 id="judul-panduan" className="font-display text-xl">{judul}</h2></div>
        <button type="button" aria-label="Tutup panduan" className="grid size-11 shrink-0 place-items-center rounded-full border border-[var(--line)]" onClick={() => dlg.current?.close()}><X size={18} aria-hidden /></button>
      </div>
      <p className="mt-2 min-h-[4.5rem]" aria-live="polite">{isi}</p>
      <img key={i} src={'/panduan/' + (i + 1) + '.webp'} alt={'Contoh tampilan: ' + judul} loading="lazy" className="mx-auto h-[46svh] w-full rounded-2xl border border-[var(--line)] bg-[var(--paper)] object-contain" />
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" className={tombol} disabled={i === 0} onClick={() => setI(i - 1)}><ChevronLeft size={18} aria-hidden />Sebelumnya</button>
        {i < LANGKAH.length - 1
          ? <button type="button" className={tombol} onClick={() => setI(i + 1)}>Berikutnya<ChevronRight size={18} aria-hidden /></button>
          : <button type="button" className={tombol} onClick={() => dlg.current?.close()}>Selesai</button>}
      </div>
    </dialog>
  </>;
}
