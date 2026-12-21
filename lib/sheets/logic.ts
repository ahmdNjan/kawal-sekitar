export type Row = Record<string, string | number>;
export const approved = (rows: Row[]) => rows.filter(r => r.status_moderasi === 'approved');
/** Baris pertama per idempotency_key yang dihitung, urutan sheet dipertahankan */
export const unik = (rows: Row[]) => [...new Map([...rows].reverse().map(r => [r.idempotency_key, r])).values()].reverse();
export const urutanRelawan = (rows: Row[], jadwalId: string, key: string) => unik(rows.filter(r => r.jadwal_id === jadwalId)).findIndex(r => r.idempotency_key === key);
