import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { currentUser, businessFor } from "@/lib/auth";
import { signalsFor, type Item, type Signals } from "@/lib/radar";
import { sendEmail } from "@/lib/email";

export const runtime = "nodejs";
export const maxDuration = 60;

// "Ask Lokly to grow my business": the owner types a goal, we answer with a plan built
// only from their real data, and "Fix everything" turns the plan into tasks for the team.
export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Log in first." }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const biz = await businessFor(user.id, String(body.businessId ?? ""));
  if (!biz) return NextResponse.json({ error: "Not found." }, { status: 404 });
  const sql = await db();
  const s = await signalsFor(sql, biz);

  if (body.action === "fix") {
    const keys: string[] = Array.isArray(body.keys) ? body.keys.map(String) : s.items.map(i => i.key);
    const chosen = s.items.filter(i => keys.includes(i.key) && i.kind !== "win");
    if (!chosen.length) return NextResponse.json({ error: "Nothing to fix right now." }, { status: 400 });
    for (const [n, i] of chosen.entries()) {
      await sql`INSERT INTO tasks (business_id, key, title, who, sort) VALUES (${biz.id}, ${"fix:" + i.key}, ${i.fix}, ${i.who}, ${100 + n})
        ON CONFLICT (business_id, key) DO UPDATE SET done = false, done_at = NULL, title = EXCLUDED.title`;
    }
    await sql`INSERT INTO audit_log (business_id, user_id, action) VALUES (${biz.id}, ${user.id}, ${"ask.fix:" + chosen.length})`.catch(() => null);
    const to = process.env.DIGEST_TO || process.env.EMAIL_REPLY_TO;
    if (to) await sendEmail(to, `Fix everything: ${biz.name} (${chosen.length} items)`,
      `<div style="font:15px/1.5 system-ui,sans-serif"><p><b>${esc(biz.name)}</b> (${esc(biz.plan)} plan) tapped Fix everything${body.goal ? ` for the goal “${esc(String(body.goal).slice(0, 200))}”` : ""}.</p><ol>${chosen.map(i => `<li>${esc(i.fix)} <span style="color:#888">(${i.who === "owner" ? "owner" : "team"}: ${esc(i.title)})</span></li>`).join("")}</ol></div>`, {}).catch(() => null);
    return NextResponse.json({ ok: true, added: chosen.length });
  }

  const goal = String(body.goal ?? "").trim().slice(0, 300);
  if (!goal) return NextResponse.json({ error: "Tell Lokly what you want to accomplish." }, { status: 400 });
  if (!s.scannedAt) return NextResponse.json({ error: "Run a scan first so Lokly has your numbers." }, { status: 400 });
  const steps = s.items.filter(i => i.kind !== "win").slice(0, 6);
  const summary = await aiSummary(goal, s, steps).catch(() => null);
  return NextResponse.json({
    goal, summary: summary ?? fallbackSummary(s, steps),
    steps: steps.map(({ key, title, fix, who, kind }) => ({ key, title, fix, who, kind })),
    wins: s.items.filter(i => i.kind === "win").map(i => i.title),
  });
}

const esc = (x: string) => x.replace(/[<>&"]/g, c => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" }[c]!));

function fallbackSummary(s: Signals, steps: Item[]) {
  if (!steps.length) return `${s.biz.name} is in good shape on everything we track. We'll keep it there and tell you the moment something changes.`;
  return `Here's what's holding ${s.biz.name} back right now, most important first. Tap Fix everything and your Lokly team starts on these today.`;
}

// The model only rewords and prioritizes: it gets the facts and may not add numbers of its own.
async function aiSummary(goal: string, s: Signals, steps: Item[]): Promise<string | null> {
  const token = process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_OIDC_TOKEN;
  if (!token || !steps.length) return null;
  const facts = steps.map((i, n) => `${n + 1}. ${i.title} Fix: ${i.fix}`).join("\n");
  const sys = `You are Lokly, a marketing team for local businesses. Reply to the owner in 2-3 short, plain sentences: say how the plan below serves their goal and which item matters most. Use ONLY numbers that appear in the facts; never estimate customers, revenue or results, and never promise outcomes. No emojis, no lists, no hype.`;
  const r = await fetch("https://ai-gateway.vercel.sh/v1/chat/completions", {
    method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: process.env.AI_MODEL || "anthropic/claude-sonnet-4.5", max_tokens: 220,
      messages: [{ role: "system", content: sys }, { role: "user", content: `Business: ${s.biz.name}\nOwner's goal: ${goal}\nFacts and plan:\n${facts}` }] }),
    signal: AbortSignal.timeout(20000),
  });
  if (!r.ok) return null;
  const j: any = await r.json().catch(() => null);
  const text = String(j?.choices?.[0]?.message?.content ?? "").trim();
  return text ? text.slice(0, 700) : null;
}
