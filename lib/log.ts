import 'server-only';
import { AppError } from './sheets/adapter';
export async function tangani(route: string, fn: () => Promise<Response>) {
  const t = Date.now(), requestId = crypto.randomUUID();
  let res: Response, error: string | undefined;
  try { res = await fn(); } catch (e) {
    error = e instanceof Error ? e.message : String(e);
    const status = e instanceof AppError ? e.status : 500;
    res = Response.json({ error: e instanceof AppError ? e.message : 'Server bermasalah, coba lagi.', requestId }, { status });
  }
  console.log(JSON.stringify({ level: error ? 'error' : 'info', route, requestId, status: res.status, ms: Date.now() - t, error }));
  return res;
}
