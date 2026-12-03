import { db, dbReady } from "@/lib/db";
// Serves an approved/queued feature photo so it can be used in Lokly's posts.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!dbReady() || !/^\d+$/.test(id)) return new Response("Not found", { status: 404 });
  const sql = await db();
  const [f] = await sql`SELECT photo FROM features WHERE id = ${id} AND consent AND status <> 'rejected'` as any[];
  const m = f?.photo?.match(/^data:(image\/\w+);base64,(.+)$/);
  if (!m) return new Response("Not found", { status: 404 });
  return new Response(Buffer.from(m[2], "base64"), { headers: { "Content-Type": m[1], "Cache-Control": "public, max-age=86400" } });
}
