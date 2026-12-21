export const bersih = (s: string) => s.replace(/<[^>]*>/g, '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').slice(0, 500);
/** Cek karakter awal SEBELUM trim agar tab/CR tetap tertangkap */
export const amanSel = (v: string | number) => {
  if (typeof v === 'number') return v;
  const s = bersih(v);
  return /^\s*[=+\-@]|^[\t\r]/.test(s) ? `'${s}` : s.trim();
};
export const maskNama = (s: string) => bersih(s).trim().split(/\s+/).map(w => `${w[0] ?? ''}***`).join(' ');
export const maskHp = (s: string) => `${s.slice(0, 4)}****${s.slice(-3)}`;
