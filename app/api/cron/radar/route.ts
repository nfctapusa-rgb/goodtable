import { NextResponse } from "next/server";
import { createHash } from "crypto";
import { db, dbReady } from "@/lib/db";
import { sendEmail, layout } from "@/lib/email";
import { signalsFor, morningThree } from "@/lib/radar";

export const runtime = "nodejs";
export const maxDuration = 300;

// Lokly Radar: every morning, each paying customer gets the 3 things worth knowing today,
// built from their real numbers, with one "Fix everything" button.
// Off until RADAR_ENABLED=1 so nothing reaches customers before the owner turns it on.
// ?dry=1 (with the admin key) shows what would be sent without sending.
export async function GET(req: Request) {
  const u = new URL(req.url);
  const ok = (process.env.CRON_SECRET && req.headers.get("authorization") === `Bearer ${process.env.CRON_SECRET}`) || (process.env.ADMIN_KEY && u.searchParams.get("key") === process.env.ADMIN_KEY);
  if (!ok) return new NextResponse("Unauthorized", { status: 401 });
  const dry = u.searchParams.get("dry") === "1";
  if (!dry && process.env.RADAR_ENABLED !== "1") return NextResponse.json({ ok: true, skipped: "RADAR_ENABLED is not 1" });
  if (!dbReady()) return NextResponse.json({ ok: false });
  const sql = await db();
  const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://lokly.pro";
  const rows = await sql`SELECT DISTINCT ON (b.id) b.id, b.name, b.plan, b.leadsnap_id, u.id AS user_id, u.email, u.name AS owner
    FROM businesses b JOIN memberships m ON m.business_id = b.id AND m.role = 'owner' JOIN users u ON u.id = m.user_id
    WHERE b.plan <> 'free' AND b.status IN ('active','trial') AND NOT u.email_opt_out
      AND NOT EXISTS (SELECT 1 FROM suppressions s WHERE lower(s.email) = lower(u.email))
    ORDER BY b.id, u.created_at LIMIT 200` as any[];
  const out: any[] = [];
  for (const r of rows) {
    try {
      const s = await signalsFor(sql, r);
      const three = morningThree(s.items);
      if (!three.length) { out.push({ biz: r.name, skipped: "nothing to report" }); continue; }
      // Same three things as last time? Don't send the same email two days running; resend weekly at most.
      const hash = createHash("sha1").update(three.map(i => i.title).join("|")).digest("hex");
      const [last] = await sql`SELECT value FROM settings WHERE key = ${"radar:" + r.id}` as any[];
      if (last?.value?.hash === hash && Date.now() - new Date(last.value.at).getTime() < 7 * 864e5) { out.push({ biz: r.name, skipped: "unchanged" }); continue; }
      const icon = { problem: "⚠️ Problem", opportunity: "💡 Opportunity", win: "✅ Win" } as const;
      const first = (r.owner ?? "").split(" ")[0];
      const paras = [
        `${first ? `Good morning, ${esc(first)}.` : "Good morning."} You have ${three.length} thing${three.length > 1 ? "s" : ""} worth knowing about ${esc(r.name)} today.`,
        ...three.map(i => `<b>${icon[i.kind]}</b><br>${esc(i.title)}<br><span style="color:#5F6B7A">${esc(i.fix)}</span>`),
      ];
      const fixable = three.some(i => i.kind !== "win");
      const html = layout("Your Lokly Morning Report", paras, fixable ? { label: "Fix everything", href: `${SITE}/dashboard?b=${r.id}&fix=1#ask` } : { label: "Open my dashboard", href: `${SITE}/dashboard?b=${r.id}` }, r.user_id, true);
      if (dry) { out.push({ biz: r.name, to: r.email, items: three.map(i => i.title) }); continue; }
      await sendEmail(r.email, `${r.name}: ${three[0].title.replace(/\.$/, "")}`.slice(0, 140), html, { userId: r.user_id, marketing: true });
      await sql`INSERT INTO settings (key, value) VALUES (${"radar:" + r.id}, ${JSON.stringify({ hash, at: new Date().toISOString() })}::jsonb)
        ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`;
      out.push({ biz: r.name, sent: true });
    } catch (e) { out.push({ biz: r.name, error: (e as Error).message }); }
  }
  return NextResponse.json({ ok: true, dry, count: out.length, results: out });
}

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
