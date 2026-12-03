import { sendEmail } from "./email";
// Instant heads-up to the owner (hello@ forwards to Gmail). Never throws.
export async function alertOwner(subject: string, lines: (string | null | undefined)[]) {
  const to = process.env.DIGEST_TO || process.env.EMAIL_REPLY_TO;
  if (!to) return;
  const k = encodeURIComponent(process.env.ADMIN_KEY ?? "");
  const esc = (s: string) => s.replace(/[<>&]/g, c => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" }[c]!));
  const html = `<div style="font:15px/1.5 system-ui,sans-serif;max-width:520px;padding:16px">${lines.filter(Boolean).map(l => `<p style="margin:6px 0">${esc(l!)}</p>`).join("")}<p style="margin-top:16px"><a href="https://lokly.pro/admin?key=${k}" style="background:#111;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none">Open admin</a></p></div>`;
  await sendEmail(to, subject, html, {}).catch(e => console.error("alertOwner failed", e));
}
