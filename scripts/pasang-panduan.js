const fs = require('fs');
const A = 'components/KawalApp.tsx', S = 'components/KawalScene3D.tsx';
let a = fs.readFileSync(A, 'utf8'), s = fs.readFileSync(S, 'utf8');
if (a.includes('<Panduan')) { console.log('Sudah terpasang'); process.exit(0); }
const i = a.indexOf('<footer className="footer-ringkas">'), k = '<div className="flex flex-wrap gap-2">', j = a.indexOf(k, i);
if (i < 0 || j < 0) { console.error('Footer tidak ketemu'); process.exit(1); }
a = a.slice(0, j + k.length) + '\n          <Panduan />' + a.slice(j + k.length);
a = a.replace(/^import .*from 'lucide-react';$/m, m => m + "\nimport Panduan from './Panduan';");
// latar peta, denah, dan grafik mengikuti tema
s = s.replace("l.malam ? '#18191B' : '#E8E5DB'", "l.malam ? '#0F172A' : '#E6F4F1'").replace("l.malam ? '#26282d' : '#cfcbbd'", "l.malam ? '#1E293B' : '#BFDDD6'");
a = a.replace(/#cfcbbd/g, '#D5ECE7').replace(/#D8F23C(?=" \/><rect width="2")/, '#93C5FD').replace('<rect width="2" height="6" fill="#18191B" />', '<rect width="2" height="6" fill="#1D4ED8" />').replace(/#D8F23C/g, '#2DD4BF');
a = a.replace('dataKey="Menunggu" stackId="a" fill="#F5F4EE"', 'dataKey="Menunggu" stackId="a" fill="#FDBA74"').replace('dataKey="Selesai" stackId="a" fill="#18191B"', 'dataKey="Selesai" stackId="a" fill="#15803D"');
fs.writeFileSync(A, a); fs.writeFileSync(S, s);
console.log('Berhasil');
