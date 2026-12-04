import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { scanMenu } from "@/lib/menuai";
export const maxDuration = 60;
// Photo of a paper menu -> menu sections. Needs the menu's edit token.
export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  const images = (Array.isArray(b.images) ? b.images : []).filter((x: any) => typeof x === "string" && /^data:image\/(jpeg|png|webp);base64,/.test(x) && x.length < 2_500_000).slice(0, 6);
  if (!images.length) return NextResponse.json({ error: "Add a photo of your menu." }, { status: 400 });
  const sql = await db();
  const [m] = await sql`SELECT id FROM menus WHERE edit_token = ${String(b.token ?? "")}` as any[];
  if (!m) return NextResponse.json({ error: "Menu not found." }, { status: 404 });
  try { return NextResponse.json(await scanMenu(images, req.headers.get("x-vercel-oidc-token"))); }
  catch (e: any) { return NextResponse.json({ error: e.message }, { status: 502 }); }
}
