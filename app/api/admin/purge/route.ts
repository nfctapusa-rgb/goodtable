import { NextResponse } from "next/server";
import { db } from "@/lib/db";

// Admin cleanup: delete test leads by business name, and a test business account (with its owner if they have nothing else).
export async function GET(req: Request) {
  const u = new URL(req.url); if (u.searchParams.get("bots") !== "1") return new NextResponse("Not found", { status: 404 });
  const fd = new FormData(); fd.set("key", u.searchParams.get("key") ?? ""); fd.set("bots", "1");
  return run(fd);
}
export async function POST(req: Request) { return run(await req.formData()); }
async function run(f: FormData) {
  if (!process.env.ADMIN_KEY || f.get("key") !== process.env.ADMIN_KEY) return new NextResponse("Not found", { status: 404 });
  const sql = await db();
  const names = String(f.get("names") ?? "").split("|").map(s => s.trim()).filter(Boolean);
  const out: any = {};
  if (names.length) out.leads = (await sql`DELETE FROM leads WHERE kind IN ('report','signup','onboarding') AND business_name ILIKE ANY(${names.map(n => n + "%")}) RETURNING id` as any[]).length;
  const bid = String(f.get("business") ?? "");
  if (bid) {
    const owners = await sql`SELECT user_id FROM memberships WHERE business_id = ${bid}` as any[];
    out.business = (await sql`DELETE FROM businesses WHERE id = ${bid} RETURNING id` as any[]).length;
    for (const o of owners) {
      const left = await sql`SELECT 1 FROM memberships WHERE user_id = ${o.user_id} LIMIT 1` as any[];
      if (!left.length) out.users = (out.users ?? 0) + (await sql`DELETE FROM users WHERE id = ${o.user_id} RETURNING id` as any[]).length;
    }
  }
  // bots=1: remove bot sign-ups (random mixed-case names, no LeadSnap profile, free plan, no payments).
  if (f.get("bots") === "1") {
    const bots = await sql`SELECT b.id, b.name FROM businesses b WHERE b.leadsnap_id IS NULL AND coalesce(b.plan,'free') = 'free'
      AND b.name ~ '^[A-Za-z]{12,}$' AND b.name ~ '[a-z][A-Z]' AND b.created_at > now() - interval '60 days'` as any[];
    out.bots = bots.map((x: any) => x.name);
    for (const x of bots) {
      const owners = await sql`SELECT user_id FROM memberships WHERE business_id = ${x.id}` as any[];
      await sql`DELETE FROM leads WHERE business_name = ${x.name}`.catch(() => null);
      await sql`DELETE FROM businesses WHERE id = ${x.id}`;
      for (const o of owners) {
        const left = await sql`SELECT 1 FROM memberships WHERE user_id = ${o.user_id} LIMIT 1` as any[];
        if (!left.length) await sql`DELETE FROM users WHERE id = ${o.user_id}`;
      }
    }
  }
  if (f.get("bots") === "1") {
    const m = await sql`DELETE FROM menus WHERE (name ~ '^[A-Za-z]{12,}$' AND name ~ '[a-z][A-Z]') OR name ~* '(https?:|www\.|promo|bonus|\$[0-9])' RETURNING name` as any[];
    out.menus = m.map((x: any) => x.name);
    await sql`DELETE FROM leads WHERE kind = 'menu' AND ((business_name ~ '^[A-Za-z]{12,}$' AND business_name ~ '[a-z][A-Z]') OR business_name ~* '(https?:|www\.|promo|bonus|\$[0-9])')`.catch(() => null);
  }
  return NextResponse.json(out);
}
