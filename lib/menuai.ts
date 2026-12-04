import { cleanData, type MenuData } from "./menus";
// Read photos of a paper menu and turn them into Lokly menu sections with an AI vision model.
export async function scanMenu(images: string[], oidc?: string | null): Promise<Pick<MenuData, "sections" | "hours">> {
  const token = process.env.AI_GATEWAY_API_KEY || oidc || process.env.VERCEL_OIDC_TOKEN;
  if (!token) throw new Error("Menu scanning isn't connected yet.");
  const sys = `You read photos of restaurant menus and copy them exactly into JSON. Rules:
- Copy every item you can read: name, description, price. Keep the restaurant's own wording and spelling. Do not invent items, descriptions or prices.
- Group items under the menu's own section headings (e.g. "Tacos", "Drinks"). If there are no headings, use a sensible one.
- Price: as printed, with $ (e.g. "$12.50"). If an item has several sizes, put them in the price like "S $8 / L $11". Omit price if none is printed.
- If opening hours are printed, put them in "hours" as one short line.
- Ignore phone numbers, addresses, logos and decorations.
Output ONLY JSON: {"sections":[{"name":"...","items":[{"name":"...","desc":"...","price":"$..."}]}],"hours":"..."}`;
  const r = await fetch("https://ai-gateway.vercel.sh/v1/chat/completions", {
    method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: process.env.AI_VISION_MODEL || process.env.AI_MODEL || "anthropic/claude-sonnet-4.5", max_tokens: 8000,
      messages: [{ role: "system", content: sys }, { role: "user", content: [
        { type: "text", text: `Here ${images.length === 1 ? "is a photo" : `are ${images.length} photos`} of our menu. Copy it into the JSON format.` },
        ...images.map(url => ({ type: "image_url", image_url: { url } })),
      ] }],
    }),
  });
  const j: any = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Couldn't read the menu right now (${j?.error?.message ?? r.status}).`);
  const text: string = j.choices?.[0]?.message?.content ?? "";
  const m = text.match(/\{[\s\S]*\}/);
  const parsed = m ? JSON.parse(m[0]) : null;
  const clean = cleanData({ sections: parsed?.sections ?? [], specials: [], hours: parsed?.hours ?? "" });
  if (!clean.sections.length) throw new Error("We couldn't read any items. Try a sharper, well-lit photo of each page.");
  return { sections: clean.sections, hours: clean.hours };
}
