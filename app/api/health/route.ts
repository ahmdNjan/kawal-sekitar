import { connection } from 'next/server';
import { repo } from '@/lib/sheets/adapter';
import { tangani } from '@/lib/log';
export async function GET() {
  await connection();
  return tangani('health', async () => { await repo.ping(); return Response.json({ ok: true, waktu: new Date().toISOString() }); });
}
