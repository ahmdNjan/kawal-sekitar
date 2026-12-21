import { describe, expect, it } from 'vitest';
import { amanSel } from '../lib/sheets/sanitize';
import { approved, unik, urutanRelawan } from '../lib/sheets/logic';

describe('kawal', () => {
  it('menetralkan formula injection', () => {
    for (const s of ['=1+1', '+62', '-2', '@SUM(A1)', '\tx', '\rx', '  =x', '<b>=x</b>']) expect(String(amanSel(s)).startsWith("'")).toBe(true);
    expect(amanSel('Parit')).toBe('Parit');
    expect(amanSel(-4)).toBe(-4);
  });
  it('menghitung dukungan dan relawan sekali per idempotency_key', () => {
    const rows = [{ jadwal_id: 'J1', idempotency_key: 'a' }, { jadwal_id: 'J1', idempotency_key: 'a' }, { jadwal_id: 'J1', idempotency_key: 'b' }];
    expect(unik(rows)).toHaveLength(2);
    expect(urutanRelawan(rows, 'J1', 'b')).toBe(1);
  });
  it('hanya meloloskan moderasi approved', () => {
    expect(approved(['approved', 'pending', 'rejected'].map(status_moderasi => ({ status_moderasi })))).toHaveLength(1);
  });
});
