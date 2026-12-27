const fs = require('fs');
const f = 'lib/sheets/adapter.ts';
let s = fs.readFileSync(f, 'utf8');
if (s.includes('export const api')) { console.log('Sudah terpasang'); process.exit(0); }
const ganti = [
  ['const env = (k: string)', 'export const env = (k: string)'],
  ['const api = () =>', 'export const api = () =>'],
  ['async function retry<T>', 'export async function retry<T>'],
  ['const append = (tab: Tab,', 'export const append = (tab: Tab,'],
];
const hilang = ganti.filter(([a]) => !s.includes(a));
if (hilang.length) { console.log('Tidak ketemu di adapter.ts:'); hilang.forEach(([a]) => console.log(' -', a)); process.exit(1); }
ganti.forEach(([a, b]) => { s = s.replace(a, b); });
fs.writeFileSync(f, s);
console.log('Berhasil');
