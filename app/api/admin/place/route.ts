import { NextResponse } from "next/server";
import { getPlace, getReviews } from "@/lib/places";
export const maxDuration = 30;
// Admin research for pitches: Google place details + a quick audit of the business website.
export async function GET(req: Request) {
  const u = new URL(req.url);
  if (!process.env.ADMIN_KEY || u.searchParams.get("key") !== process.env.ADMIN_KEY) return new NextResponse("Not found", { status: 404 });
  const id = u.searchParams.get("id") ?? "";
  const p: any = await getPlace(id).catch(e => ({ error: String(e) }));
  const reviews = await getReviews(id).catch(() => []);
  let site: any = null;
  const url = u.searchParams.get("site") || p.websiteUri;
  if (url) {
    try {
      const r = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 LoklyAudit" }, redirect: "follow" });
      const h = await r.text();
      const text = h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
      site = {
        status: r.status, bytes: h.length, title: h.match(/<title[^>]*>([^<]*)/i)?.[1] ?? null,
        description: h.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)/i)?.[1] ?? null,
        platform: /wix\.com|wixstatic/i.test(h) ? "Wix" : /squarespace/i.test(h) ? "Squarespace" : /shopify/i.test(h) ? "Shopify" : /wp-content/i.test(h) ? "WordPress" : /godaddy|websitebuilder/i.test(h) ? "GoDaddy" : /webflow/i.test(h) ? "Webflow" : "other",
        schema: /application\/ld\+json/i.test(h), menuSchema: /"Menu"|hasMenu/i.test(h),
        ordering: [...new Set((h.match(/https?:\/\/[^"'\s<>]*(chownow|ubereats|doordash|grubhub|toasttab|clover|square\.site|postmates|order\.online)[^"'\s<>]*/gi) ?? []).map(x => x.slice(0, 120)))].slice(0, 10),
        prices: (text.match(/\$\d+(\.\d\d)?/g) ?? []).length,
        images: (h.match(/<img/gi) ?? []).length,
        text: text.slice(0, 2500),
        links: [...new Set((h.match(/href=["']([^"'#]+)/gi) ?? []).map(x => x.slice(6)))].slice(0, 40),
      };
    } catch (e) { site = { error: String(e) }; }
  }
  return NextResponse.json({ place: { name: p.displayName?.text, address: p.formattedAddress, phone: p.nationalPhoneNumber, rating: p.rating, reviews: p.userRatingCount, category: p.primaryTypeDisplayName?.text, website: p.websiteUri, hours: p.regularOpeningHours, photos: (p.photos ?? []).map((x: any) => x.name).slice(0, 20), error: p.error }, reviews: reviews.slice(0, 5), site });
}
