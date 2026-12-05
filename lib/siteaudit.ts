// Quick, honest website check used by Launch Package decks and the outdated-website lead finder.
// Every finding is something we actually detected in the page HTML; nothing is guessed.
export interface SiteAudit {
  ok: boolean; status?: number; https: boolean; platform: string; title: string | null; description: string | null;
  viewport: boolean; schema: boolean; ordering: string[]; copyrightYear: number | null; bytes: number;
  findings: string[]; outdated: boolean;
}

export async function auditSite(url: string, opts: { restaurant?: boolean } = {}): Promise<SiteAudit | null> {
  if (!url) return null;
  let h = "", status = 0, finalUrl = url;
  try {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 8000);
    const r = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 (compatible; LoklyAudit/1.0)" }, redirect: "follow", signal: ctl.signal });
    clearTimeout(t); status = r.status; finalUrl = r.url || url; h = (await r.text()).slice(0, 600_000);
  } catch { return { ok: false, https: url.startsWith("https"), platform: "unknown", title: null, description: null, viewport: false, schema: false, ordering: [], copyrightYear: null, bytes: 0, findings: ["Your website didn't load when we checked it. Customers who click it from Google may be hitting the same wall."], outdated: true }; }
  const platform = /wix\.com|wixstatic/i.test(h) ? "Wix" : /squarespace/i.test(h) ? "Squarespace" : /cdn\.shopify|shopify\.com/i.test(h) ? "Shopify" : /wp-content/i.test(h) ? "WordPress" : /godaddy|websitebuilder|wsimg\.com/i.test(h) ? "GoDaddy" : /webflow/i.test(h) ? "Webflow" : "custom";
  const title = h.match(/<title[^>]*>([^<]*)/i)?.[1]?.trim() || null;
  const description = h.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)/i)?.[1]?.trim() || null;
  const viewport = /<meta[^>]+name=["']viewport/i.test(h);
  const schema = /application\/ld\+json/i.test(h);
  const ordering = [...new Set((h.match(/(chownow|ubereats|doordash|grubhub|toasttab|clover|square\.site|order\.online|opentable|resy|booksy|vagaro|calendly|squareup\.com\/appointments)/gi) ?? []).map(x => x.toLowerCase()))];
  const years = [...h.matchAll(/(?:©|&copy;|copyright)\s*(?:\d{4}\s*[-–]\s*)?(20\d\d|19\d\d)/gi)].map(m => +m[1]);
  const copyrightYear = years.length ? Math.max(...years) : null;
  const https = finalUrl.startsWith("https");
  const now = new Date().getFullYear();
  const f: string[] = [];
  if (status >= 400) f.push(`Your website returned an error (${status}) when we opened it.`);
  if (!https) f.push("Your site isn't secure (no https). Browsers show a \"Not secure\" warning to visitors.");
  if (!viewport) f.push("Your site isn't set up for phones. Most people searching on Google are on a phone.");
  if (copyrightYear && copyrightYear <= now - 2) f.push(`The footer still says © ${copyrightYear}. To customers that reads as "nobody's updating this."`);
  if (!description) f.push("No search description, so Google writes its own snippet for you.");
  if (!schema) f.push("No business data for Google and AI search (schema), so they have to guess your hours, menu and services.");
  if (opts.restaurant && !ordering.length) f.push("No online ordering link on the site. Hungry visitors have to go find you on another app.");
  if (title && title.length < 12) f.push(`Your page title is just "${title}", which doesn't tell Google what you do or where.`);
  const outdated = status >= 400 || !https || !viewport || (copyrightYear !== null && copyrightYear <= now - 2) || f.length >= 3;
  return { ok: status > 0 && status < 400, status, https, platform, title, description, viewport, schema, ordering, copyrightYear, bytes: h.length, findings: f, outdated };
}
