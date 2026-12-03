// Lokly's own social handles. Set LOKLY_INSTAGRAM / LOKLY_FACEBOOK in Vercel (handle or full URL).
const norm = (v: string | undefined, base: string) => !v ? "" : /^https?:/.test(v) ? v : base + v.replace(/^@/, "");
export const IG = () => norm(process.env.NEXT_PUBLIC_LOKLY_INSTAGRAM || process.env.LOKLY_INSTAGRAM, "https://instagram.com/");
export const FB = () => norm(process.env.NEXT_PUBLIC_LOKLY_FACEBOOK || process.env.LOKLY_FACEBOOK, "https://facebook.com/");
