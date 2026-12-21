# KAWAL SEKITAR (Prompt 1: frontend, data mock)

## Arsitektur
Halaman statis Next.js → `KawalApp` (client) → scene 3D dimuat `ssr:false`. Data mock berbentuk sama dengan baris Sheets, sehingga Prompt 2 cukup mengganti sumbernya lewat BFF + Adapter (siap pindah ke PostgreSQL).

| Tab | Kolom inti (tipe) |
|---|---|
| laporan_masalah | id, judul, lokasi, ringkasan (string); kategori (enum); sila (1-5); grid_x, grid_z (number); status (menunggu/diproses/selesai); mendesak (bool); moderasi (pending/approved/rejected); pelapor (string, di-masking); dukungan_awal (int); created_at (ISO); idempotency_key (uuid) |
| dukungan_log | id, laporan_id, device_hash, created_at; idempotency_key = laporan_id:device |
| jadwal_kerja_bakti | id, laporan_id, judul, tanggal (ISO), alat (csv), kuota (int), terisi_awal (int), status |
| relawan_log | id, jadwal_id, nama, no_hp (PII), created_at; idempotency_key = jadwal_id:no_hp |
| audit_progres_log | id, laporan_id, status, catatan, aktor, created_at; idempotency_key = laporan_id:status:created_at |

## ADR
1. Baca Sheets lewat ISR 60 dtk + cache tag, revalidasi setelah tulis, agar kuota API aman.
2. Dukungan, relawan, dan progres bersifat append-only; hitungan diturunkan dari log yang dideduplikasi.
3. Di <768px: dpr ≤1.5, tanpa bayangan dan parallax; bila WebGL gagal, pakai Denah 2D.

## Struktur
```
app/        layout.tsx  page.tsx  globals.css
components/ KawalApp.tsx  KawalScene3D.tsx
data/       mock.ts
types/      kawal.ts
```

## Pasang
`npm i three @react-three/fiber @react-three/drei gsap recharts lucide-react` (proyek create-next-app + TypeScript + Tailwind).
