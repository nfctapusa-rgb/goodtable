import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { buyUrl, variants, sellingPlans } from "@/lib/shopify";
import { db, dbReady } from "@/lib/db";

// /api/buy?item=nfc&qty=3&b=<businessId>&ref=<leadId> -> Shopify checkout for one-time items.
export async function GET(req: Request) {
  const u = new URL(req.url);
  const user = await currentUser().catch(() => null);
  let email = user?.email;
  const qty = Number(u.searchParams.get("qty") ?? 1);
  // Holiday Launch Package: $64 setup + $25/mo Google Management (subscription) in one checkout = $89 today, then $25/mo.
  if (u.searchParams.get("item") === "launch") {
    const v = variants(), sp = sellingPlans();
    if (!v.launch || !v.plan_local || !process.env.SHOPIFY_STORE_DOMAIN) return NextResponse.redirect(new URL("/launch", req.url), 303);
    const e = (s: string) => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
    const ref = (u.searchParams.get("ref") ?? "").slice(0, 120), biz = (u.searchParams.get("b") ?? "").slice(0, 80);
    const props = (i: number) => `${ref ? `<input type="hidden" name="items[${i}][properties][_lokly_ref]" value="${e(ref)}">` : ""}${biz ? `<input type="hidden" name="items[${i}][properties][_lokly_business]" value="${e(biz)}">` : ""}`;
    const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Lokly checkout</title>
<body style="font-family:Arial,sans-serif;padding:40px;text-align:center"><p>Taking you to secure checkout…</p>
<form id="f" method="post" action="https://${process.env.SHOPIFY_STORE_DOMAIN}/cart/add">
<input type="hidden" name="items[0][id]" value="${e(v.launch)}"><input type="hidden" name="items[0][quantity]" value="1">${props(0)}
<input type="hidden" name="items[1][id]" value="${e(v.plan_local)}"><input type="hidden" name="items[1][quantity]" value="1">${sp.plan_local ? `<input type="hidden" name="items[1][selling_plan]" value="${e(sp.plan_local)}">` : ""}${props(1)}
<input type="hidden" name="return_to" value="/checkout${email ? `?checkout[email]=${encodeURIComponent(email)}` : ""}">
<button type="submit" style="padding:14px 24px;font-size:16px">Continue to checkout</button></form>
<script>fetch("https://${process.env.SHOPIFY_STORE_DOMAIN}/cart/clear.js",{method:"POST",mode:"no-cors",credentials:"include"}).finally(()=>document.getElementById("f").submit())</script></body>`;
    return new NextResponse(html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
  }
  // NFC menu cards: ?menu=<slug> -> we program every card to that restaurant's live menu.
  let attrs: Record<string, string> | undefined, note: string | undefined;
  const slug = u.searchParams.get("menu");
  if (slug && dbReady()) {
    const sql = await db();
    const [m] = await sql`SELECT slug, name, email FROM menus WHERE slug = ${slug}` as any[];
    if (m) {
      const link = `https://lokly.pro/m/${m.slug}`;
      attrs = { "Restaurant": m.name, "Program cards to": `${link}?t=<table #>&src=nfc`, "Tables": String(qty), ...(qty >= 20 ? { "Deal": "20+ cards: 1 free month Google Management" } : {}) };
      note = `Program ${qty} NFC menu cards for ${m.name}. Card N -> ${link}?t=N&src=nfc (N = 1 to ${qty}), label each card Table N.${qty >= 20 ? " Deal: 1 free month of Google Management." : ""}`;
      email = email ?? m.email ?? undefined;
    }
  }
  const url = buyUrl(u.searchParams.get("item") ?? "", qty, { businessId: u.searchParams.get("b") ?? undefined, email, ref: u.searchParams.get("ref") ?? undefined, attrs, note });
  return NextResponse.redirect(url ?? new URL("/pricing#addons", req.url), 303);
}
