import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { houseConnectUrl, setHouse, publishHouse, runHouseWeekly, imageUrl, HOUSE_NETWORKS } from "@/lib/house";

// Admin actions for Lokly's own socials: connect, autopilot toggle, draft week, approve, edit, skip, post a custom one.
export async function POST(req: Request) {
  const f = await req.formData();
  const key = String(f.get("key") ?? "");
  const user = await currentUser().catch(() => null);
  if (!user?.is_admin && !(process.env.ADMIN_KEY && key === process.env.ADMIN_KEY)) return new NextResponse("Not found", { status: 404 });
  const back = new URL(`/admin/social${key ? `?key=${encodeURIComponent(key)}` : ""}`, req.url);
  const action = String(f.get("action") ?? "");
  const sql = await db();
  try {
    if (action === "connect") return NextResponse.redirect(await houseConnectUrl(), 303);
    if (action === "autopilot") await setHouse({ autopilot: f.get("on") === "1" });
    if (action === "draft") await runHouseWeekly();
    const id = Number(f.get("id") ?? 0);
    if (action === "approve" && id) {
      const caption = String(f.get("caption") ?? "").trim();
      const platforms = HOUSE_NETWORKS.filter(n => f.get(`p_${n}`));
      if (caption) await sql`UPDATE house_posts SET caption = ${caption.slice(0, 2200)} WHERE id = ${id} AND status <> 'scheduled'`;
      if (platforms.length) await sql`UPDATE house_posts SET platforms = ${platforms} WHERE id = ${id} AND status <> 'scheduled'`;
      await sql`UPDATE house_posts SET status = 'pending' WHERE id = ${id} AND status = 'error'`;
      await publishHouse(id);
    }
    if (action === "feature" && id) {
      const [ft] = await sql`SELECT id, business, instagram, city, story FROM features WHERE id = ${id} AND consent` as any[];
      if (!ft) throw new Error("Feature not found.");
      const tag = ft.instagram ? `@${ft.instagram}` : ft.business;
      const caption = `Local spotlight: ${tag}${ft.city ? ` in ${ft.city}` : ""} 📍\n\n${ft.story ? ft.story + "\n\n" : ""}Go show them some love and leave them a Google review.\n\nWant your business featured? Send us a photo: lokly.pro/featured\n\n#shoplocal #smallbusiness #supportlocal`;
      const img = `${process.env.NEXT_PUBLIC_SITE_URL || "https://lokly.pro"}/api/og/post?fid=${ft.id}&h=${encodeURIComponent("Local spotlight: " + ft.business)}&s=${encodeURIComponent(ft.city || "Featured on Lokly")}&c=${encodeURIComponent("Get featured: lokly.pro/featured")}`;
      const when = String(f.get("when") ?? "");
      const [row] = await sql`INSERT INTO house_posts (kind, caption, image, platforms, scheduled_for, week)
        VALUES (${`Feature ${ft.id}`}, ${caption}, ${img}, ${["instagram", "facebook"]}, ${(when ? new Date(when) : new Date(Date.now() + 20 * 60e3)).toISOString()}, -1) RETURNING id` as any[];
      await sql`UPDATE features SET status = 'posted' WHERE id = ${ft.id}`;
      await publishHouse(row.id);
    }
    if (action === "batch") {
      // posts: JSON [{caption, head, sub, bg, when, platforms?}]
      const list = JSON.parse(String(f.get("posts") ?? "[]")) as any[];
      let n = 0;
      for (const x of list.slice(0, 40)) {
        const at = new Date(x.when);
        if (!x.caption || isNaN(+at)) continue;
        const [row] = await sql`INSERT INTO house_posts (kind, caption, image, platforms, scheduled_for, week)
          VALUES (${`Photo ${Date.now()}-${n}`}, ${String(x.caption).slice(0, 2200)}, ${imageUrl(String(x.head).slice(0, 90), String(x.sub ?? "lokly.pro").slice(0, 90), x.bg || undefined)}, ${x.platforms ?? ["instagram", "facebook"]}, ${at.toISOString()}, -1) RETURNING id` as any[];
        await publishHouse(row.id); n++;
      }
      back.searchParams.set("count", String(n));
    }
    if (action === "reject_feature" && id) await sql`UPDATE features SET status = 'rejected' WHERE id = ${id}`;
    if (action === "skip" && id) await sql`UPDATE house_posts SET status = 'skipped' WHERE id = ${id} AND status <> 'scheduled'`;
    if (action === "custom") {
      const caption = String(f.get("caption") ?? "").trim().slice(0, 2200);
      if (!caption) throw new Error("Write a caption first.");
      const when = String(f.get("when") ?? "");
      const at = when ? new Date(when) : new Date(Date.now() + 20 * 60e3);
      const head = String(f.get("head") ?? "").trim().slice(0, 90) || "Free Google report";
      const platforms = HOUSE_NETWORKS.filter(n => f.get(`p_${n}`));
      const [row] = await sql`INSERT INTO house_posts (kind, caption, image, platforms, scheduled_for, week)
        VALUES (${`Custom ${Date.now()}`}, ${caption}, ${imageUrl(head, String(f.get("sub") ?? "").slice(0, 90) || "lokly.pro", f.get("bg") ? String(f.get("bg")) : undefined)}, ${platforms.length ? platforms : HOUSE_NETWORKS}, ${at.toISOString()}, -1) RETURNING id` as any[];
      await publishHouse(row.id);
    }
    back.searchParams.set("ok", action);
  } catch (e) { back.searchParams.set("err", (e as Error).message.slice(0, 200)); }
  return NextResponse.redirect(back, 303);
}

// Same actions from a link (for running admin tasks remotely). Requires the admin key.
export async function GET(req: Request) {
  const u = new URL(req.url);
  if (!process.env.ADMIN_KEY || u.searchParams.get("key") !== process.env.ADMIN_KEY || !u.searchParams.get("action")) return new NextResponse("Not found", { status: 404 });
  const fd = new FormData();
  for (const [k, v] of u.searchParams) fd.set(k, v);
  const r = await POST(new Request(req.url, { method: "POST", body: fd }));
  const loc = r.headers.get("location") ?? "";
  return NextResponse.json({ ok: !/[?&]err=/.test(loc), result: decodeURIComponent(loc.split("?")[1] ?? "") });
}
