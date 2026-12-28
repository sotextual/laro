import { askBackend } from '@/lib/vercel/backend';

// Vercel only: next.config.ts sends /api/* here. Anywhere else the real API is app/api.
export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ path: string[] }> };
async function handle(req: Request, { params }: Props) {
  if (!process.env.VERCEL) return Response.json({ error: 'Not found.' }, { status: 404 });
  return askBackend(req, (await params).path);
}
export { handle as GET, handle as POST };
