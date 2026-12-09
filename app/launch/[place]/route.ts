import { getPlace, getReviews } from "@/lib/places";
import { auditSite } from "@/lib/siteaudit";
import { DECK_CSS, DECK_JS, DECK_BAR } from "@/lib/deckshell";
import { variants } from "@/lib/shopify";

export const maxDuration = 30;
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const FOOD = /restaurant|cafe|coffee|bakery|bar|food|pizza|meal|sandwich|deli|diner|grill|taco|sushi|brewery/i;

// /launch/<google place id> → a personal Launch Package pitch deck built from the business's real
// Google profile and a live check of their website. $89 launch if they already have a site, $299 build if not.
export async function GET(req: Request, { params }: { params: Promise<{ place: string }> }) {
  const { place } = await params;
  let p: any;
  try { p = await getPlace(decodeURIComponent(place)); } catch { return new Response("We couldn't find that business on Google.", { status: 404 }); }
  const name = p.displayName?.text ?? "Your business";
  const cat = p.primaryTypeDisplayName?.text ?? "";
  const food = FOOD.test(`${cat} ${(p.types ?? []).join(" ")}`);
  const site: string | undefined = p.websiteUri;
  const [audit, reviews] = await Promise.all([site ? auditSite(site, { restaurant: food }) : null, getReviews(p.id).catch(() => [])]);
  const hasSite = !!site;
  const photos: string[] = (p.photos ?? []).map((x: any) => `/api/photo?n=${encodeURIComponent(x.name)}`).slice(0, 4);
  const hero = photos[0] ?? (food ? "/stock/restaurant-table.jpg" : "/stock/google-phone.jpg");
  const city = (p.addressComponents ?? []).find((c: any) => c.types?.includes("locality"))?.longText ?? "";
  const rating = p.rating ? `${Number(p.rating).toFixed(1)}★` : "–";
  const count = p.userRatingCount ?? 0;
  const quote = reviews.find(r => r.rating >= 5 && r.text && r.text.length > 40 && r.text.length < 220);
  const u = new URL(req.url);
  const ref = `launch-${p.id}`;
  const v = variants();
  const launchHref = v.launch ? `/api/buy?item=launch&ref=${encodeURIComponent(ref)}` : `sms:+13233320577?&body=${encodeURIComponent(`Hi Mark, this is ${name}. Let's do the $89 Launch Package.`)}`;
  const siteHref = `/start?plan=site&name=${encodeURIComponent(name)}&place=${encodeURIComponent(p.id)}&src=launch`;
  const localHref = `/start?plan=local&name=${encodeURIComponent(name)}&place=${encodeURIComponent(p.id)}${site ? `&website=${encodeURIComponent(site)}` : ""}&src=launch`;
  const main = hasSite
    ? { price: "$89", unit: " first month", tag: "Holiday deal: free website optimization, then $25/mo", what: "We refresh the website you already have (or rebuild it) and optimize your Google profile.", href: launchHref, cta: "Start the $89 Launch Package" }
    : { price: "$89", unit: " first month", tag: "Holiday deal: free website build, then $25/mo", what: "Through Jan 1 we build your website for free and optimize your Google profile.", href: launchHref, cta: "Start the $89 Launch Package" };
  const findings = audit?.findings.length ? audit.findings : hasSite ? ["Your site loads and has the basics. We'd tighten it up for Google and AI search and keep it fresh every month."] : [];

  const slides = [
    `<section class="slide dark"><img class="hero-bg" src="${esc(hero)}" alt=""><div class="shade"></div><div class="in rel">
      <p class="eyebrow">${esc(name)} × Lokly</p><h1>Your Launch Package</h1>
      <p class="lead">Exactly what we'd do for ${esc(name)}${city ? ` in ${esc(city)}` : ""}, and why it pays for itself.</p></div></section>`,
    `<section class="slide wine"><div class="in"><p class="eyebrow">Where you are on Google today</p><h2>${count >= 20 && (p.rating ?? 0) >= 4.5 ? "Customers already like you." : "There's room to grow here."}</h2>
      <div class="stats"><div class="stat" style="background:#17603C;border-color:#2A8F5C"><p class="big">${esc(rating)}</p><p>Your Google rating.</p></div>
      <div class="stat" style="background:#17603C;border-color:#2A8F5C"><p class="big">${count}</p><p>Google reviews. The shops that win "near me" searches keep new reviews coming every week.</p></div></div>
      ${quote ? `<p class="lead">“${esc(quote.text)}” – ${esc(quote.author)}</p>` : ""}</div></section>`,
    hasSite
      ? `<section class="slide"><div class="in"><p class="eyebrow">We checked ${esc(site!.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, ""))}</p><h2>What we found on your website</h2>
        <ul class="checks">${findings.map(f => `<li>${esc(f)}</li>`).join("")}</ul>
        <p class="lead">${audit?.platform && audit.platform !== "custom" && audit.platform !== "unknown" ? `It's built on ${esc(audit.platform)}. ` : ""}${audit?.findings.length ? "If you're paying monthly for a site like this, it isn't working as hard as it should for you." : "A good base. We'd make it work harder for you on Google every month."}</p></div></section>`
      : `<section class="slide"><div class="in"><p class="eyebrow">Your website</p><h2>Google doesn't show a website for you.</h2>
        <p class="lead">When people find ${esc(name)} on Google there's nowhere to click for your ${food ? "menu, hours or online ordering" : "services, prices or booking"}. A website gives Google more to rank you on and gives customers a reason to choose you.</p></div></section>`,
    `<section class="slide"><div class="in"><p class="eyebrow">Month one</p><h2>What we do</h2><ul class="checks">
      <li>${hasSite ? "Refresh your current website (or rebuild it on our platform): fast, mobile-first, your photos, your hours" : "Build your website from your Google profile and photos: fast, mobile-first, ready in days"}</li>
      <li>Optimize your Google profile: categories, services, description, photos, hours matched everywhere</li>
      <li>Add business data (schema) so Google and AI search know exactly what you offer</li>
      ${food ? "<li>Connect your online ordering: Uber Eats, DoorDash, ChowNow or Toast</li>" : "<li>Add your booking or contact button where customers actually tap</li>"}
      <li>Free NFC review card for your counter: one tap opens your Google review page</li></ul></div></section>`,
    `<section class="slide dark"><div class="in"><p class="eyebrow">Found everywhere</p><h2>Not just Google.</h2>
      <div class="domains"><div class="dom pick">Google Search & Maps</div><div class="dom">Bing & Yahoo</div><div class="dom">Apple Maps</div><div class="dom">ChatGPT & AI search</div></div>
      <p class="lead">We submit your site to Google Search Console and Bing Webmaster Tools and set up Apple Business Connect, so ${esc(name)} shows up wherever people look.</p></div></section>`,
    `<section class="slide"><div class="in"><p class="eyebrow">Every month after</p><h2>$25 a month. We keep it all fresh.</h2><ul class="checks">
      <li>A reply to every Google review</li><li>Weekly posts and offers on your Google profile</li><li>Website updates whenever you text us a change</li><li>A monthly email with your calls, directions and views</li></ul>
      <p class="lead">Month to month. Cancel anytime.</p></div></section>`,
    `<section class="slide"><div class="in"><p class="eyebrow">Your options</p><h2>Pick how you start</h2><div class="offers">
      <div class="offer hot"><h3>Holiday Launch Package · ends Jan 1</h3><p class="big">${main.price}<span style="font-size:.45em">${main.unit}</span></p><span class="tag" style="margin:0 0 14px">${esc(main.tag)}</span><p>${esc(main.what)}</p></div>
      <div class="offer"><h3>Google only</h3><p class="big">$25<span style="font-size:.45em">/mo</span></p><p>We manage your Google profile and you get the free NFC review card. Add the website anytime.</p></div></div></div></section>`,
    `<section class="slide wine"><div class="in"><p class="eyebrow">Ready when you are</p><h2>Let's launch ${esc(name)}.</h2>
      <div class="ctas"><a class="btn light" href="${esc(main.href)}">${esc(main.cta)}</a><a class="btn" style="border:2px solid var(--cream)" href="${esc(localHref)}">Just Google, $25/mo</a></div>
      <p class="lead">Questions? Text Mark at (323) 332-0577 or email hello@lokly.pro.</p></div></section>`,
  ];

  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex">
<title>${esc(name)} × Lokly Launch Package</title><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=Archivo:wght@400;600;700&display=swap">
<style>${DECK_CSS}</style></head><body><div class="deck" id="deck">${slides.join("\n")}</div>${DECK_BAR}<p style="position:fixed;left:0;right:0;bottom:84px;z-index:9;margin:0;text-align:center;font:600 14px Archivo,Arial,sans-serif;color:#F3EADB;background:rgba(34,30,28,.85);padding:8px 12px">Ask me about a free rate check on your card processing, \$250 if we beat your rate.</p><script>${DECK_JS}</script></body></html>`;
  void u; void siteHref;
  return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, s-maxage=86400, stale-while-revalidate=604800" } });
}
