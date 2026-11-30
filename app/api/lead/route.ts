import { NextResponse } from "next/server";
import { saveLead } from "@/lib/leads";
import { sendEmail } from "@/lib/email";

const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));

export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  const email = String(b.email ?? "").trim();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return NextResponse.json({ error: "Enter a valid email." }, { status: 400 });
  await saveLead({ kind: "report", source: `${b.src ?? "web"}:saved`, businessName: b.businessName, website: b.website, placeId: b.placeId, city: b.city, score: Number(b.score) || null, contactName: b.name, email, phone: b.phone });

  // Email the owner a copy of their report (the form promises one).
  try {
    const name = esc(String(b.businessName ?? "your business").slice(0, 120));
    const first = esc(String(b.name ?? "").trim().split(/\s+/)[0] ?? "");
    const base = "https://lokly.pro";
    const link = b.placeId ? `${base}/grader?place=${encodeURIComponent(String(b.placeId))}&src=email` : `${base}/grader?src=email`;
    const start = `${base}/start?plan=local&name=${encodeURIComponent(String(b.businessName ?? ""))}&website=${encodeURIComponent(String(b.website ?? ""))}&place=${encodeURIComponent(String(b.placeId ?? ""))}&src=email`;
    const fixes: string[] = Array.isArray(b.fixes) ? b.fixes.slice(0, 3).map((x: unknown) => esc(String(x).slice(0, 160))) : [];
    const score = Number(b.score);
    const html = `<div style="font:16px/1.5 system-ui,sans-serif;max-width:520px;margin:auto;padding:24px;color:#142133">
<p>Hi${first ? " " + first : ""},</p>
<p>Here's your free Google report for <b>${name}</b>${Number.isFinite(score) && score > 0 ? `. Your score: <b>${score}/100</b>` : ""}.</p>
${fixes.length ? `<p><b>The ${fixes.length === 1 ? "fix" : `${fixes.length} fixes`} that matter most:</b></p><ol>${fixes.map(f => `<li>${f}</li>`).join("")}</ol>` : ""}
<p><a href="${link}" style="display:inline-block;background:#142133;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:600">Open my full report</a></p>
<p>Want us to fix it for you? Google management is $25 a month: review replies, weekly posts, fresh photos and a monthly results email. Month to month, cancel anytime.</p>
<p><a href="${start}">Start for $25/mo</a> or just reply to this email with questions.</p>
<p>Mark<br/>Lokly</p>
<p style="color:#667;font-size:12px">${esc(process.env.BUSINESS_POSTAL_ADDRESS ?? "Lokly, Los Angeles, CA")}</p></div>`;
    await sendEmail(email, `Your Google report for ${String(b.businessName ?? "your business").slice(0, 80)}`, html);
  } catch {}
  return NextResponse.json({ ok: true });
}
