import { NextResponse } from "next/server";
import { db, dbReady } from "@/lib/db";

// "Get featured on Lokly": a business sends a photo + permission for us to share it on Lokly's Instagram/Facebook.
export async function POST(req: Request) {
  if (!dbReady()) return NextResponse.json({ error: "Not available right now." }, { status: 503 });
  const b = await req.json().catch(() => ({}));
  if (b.website || !(Number(b.t) >= 2500)) return NextResponse.json({ ok: true });
  const str = (v: any, n: number) => String(v ?? "").trim().slice(0, n);
  const email = str(b.email, 120).toLowerCase(), business = str(b.business, 120), photo = String(b.photo ?? "");
  if (!business) return NextResponse.json({ error: "Add your business name." }, { status: 400 });
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return NextResponse.json({ error: "Enter a valid email." }, { status: 400 });
  if (!/^data:image\/(jpeg|png|webp);base64,/.test(photo) || photo.length > 1_600_000) return NextResponse.json({ error: "Add a photo (JPG or PNG)." }, { status: 400 });
  if (b.consent !== true) return NextResponse.json({ error: "Check the box so we can share your photo." }, { status: 400 });
  const sql = await db();
  await sql`INSERT INTO features (business, name, email, instagram, city, story, photo, consent)
    VALUES (${business}, ${str(b.name, 80) || null}, ${email}, ${str(b.instagram, 60).replace(/^@/, "") || null}, ${str(b.city, 80) || null}, ${str(b.story, 400) || null}, ${photo}, true)`;
  await sql`INSERT INTO leads (kind, source, business_name, email) VALUES ('feature', 'featured', ${business}, ${email})`.catch(() => null);
  return NextResponse.json({ ok: true });
}
