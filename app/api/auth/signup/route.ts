import { alertOwner } from "@/lib/alert";
import { NextResponse } from "next/server";
import { db, dbReady } from "@/lib/db";
import { hashPassword, createSession, createBusinessFromReport } from "@/lib/auth";
import { readAttr, track } from "@/lib/track";
import { sendTemplate } from "@/lib/email";

export async function POST(req: Request) {
  if (!dbReady()) return NextResponse.json({ error: "Accounts aren't connected yet. Add a Postgres database in Vercel." }, { status: 503 });
  const b = await req.json().catch(() => ({}));
  const email = String(b.email ?? "").trim().toLowerCase();
  const password = String(b.password ?? "");
  const name = String(b.name ?? "").trim().slice(0, 80) || null;
  // Bot filter: real signups come from our form (it sends how long the page was open and leaves the hidden field empty).
  // Bots post straight to this URL with random-letter names and dotted Gmail addresses. Answer "ok" so they don't adapt.
  const nm = String(b.name ?? "") + " " + String(b.businessName ?? "");
  const randomName = /\b(?=[A-Za-z]*[a-z][A-Z])[A-Za-z]{12,}\b/.test(nm) && !/\s/.test(String(b.name ?? "").trim());
  const dotted = /^([a-z0-9]\.){3,}/.test(email.split("@")[0]) || /\.\./.test(email.split("@")[0]);
  if (b.website || !(Number(b.t) >= 2500) || randomName || dotted) return NextResponse.json({ ok: true });
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return NextResponse.json({ error: "Enter a valid email." }, { status: 400 });
  if (password.length < 8) return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });
  const sql = await db();
  const exists = await sql`SELECT 1 FROM users WHERE email = ${email}`;
  if (exists.length) return NextResponse.json({ error: "An account with that email already exists. Log in instead." }, { status: 409 });
  const attr = await readAttr();
  const [u] = await sql`INSERT INTO users (email, name, password_hash, source, attribution) VALUES (${email}, ${name}, ${hashPassword(password)}, ${attr.s ?? "direct"}, ${JSON.stringify(attr)}) RETURNING id`;
  const bizId = await createBusinessFromReport(u.id, b.report, b.businessName);
  await createSession(u.id);
  await track("register", { attr, userId: u.id, businessId: bizId, meta: { withReport: !!b.report?.checks } });
  await sendTemplate(u.id, "welcome", { businessId: bizId });
  await alertOwner(`👋 New Lokly sign-up: ${String(b.businessName ?? b.name ?? email)}`, [`${String(b.name ?? "")} · ${email}`, b.businessName ? `Business: ${b.businessName}` : null, "Free account. Reach out today: they're warm right now. Once they pay, their plan turns on by itself."]);
  return NextResponse.json({ ok: true });
}
