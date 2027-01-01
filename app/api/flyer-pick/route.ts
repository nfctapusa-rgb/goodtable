import { NextResponse } from "next/server";
import { sendEmail } from "@/lib/email";

// Client flyer picks from /clients/<client> pages. Emails Mark right away.
const TO = "quickmarkr@gmail.com";
const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const clip = (v: unknown, n: number) => String(v ?? "").trim().slice(0, n);

export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  const client = clip(b.client, 120), front = clip(b.front, 120), back = clip(b.back, 120);
  const name = clip(b.name, 80), notes = clip(b.notes, 1500);
  if (!client || !front || !back) return NextResponse.json({ error: "Pick a front and a back." }, { status: 400 });
  const html = `<div style="font:16px/1.5 system-ui,sans-serif;max-width:520px;padding:16px;color:#142133">
<h2 style="margin:0 0 12px">${esc(client)} picked a flyer</h2>
<p style="margin:6px 0"><b>Front:</b> ${esc(front)}</p>
<p style="margin:6px 0"><b>Back:</b> ${esc(back)}</p>
${name ? `<p style="margin:6px 0"><b>From:</b> ${esc(name)}</p>` : ""}
${notes ? `<p style="margin:12px 0 6px"><b>Notes:</b></p><p style="margin:0;white-space:pre-wrap">${esc(notes)}</p>` : ""}
<p style="margin-top:16px;color:#5F6B7A;font-size:13px">Sent from lokly.pro/clients/clarity-and-cut</p></div>`;
  try {
    const r = await sendEmail(TO, `Flyer pick: ${client} (front ${front}, back ${back})`, html);
    if ((r as { skipped?: boolean })?.skipped) return NextResponse.json({ error: "Email not configured." }, { status: 503 });
  } catch (e) {
    console.error("flyer-pick email failed", e);
    return NextResponse.json({ error: "Couldn't send." }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
