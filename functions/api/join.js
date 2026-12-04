// Founding Party sign-ups -> Cloudflare Workers KV (binding: SIGNUPS, namespace randomencounters-signups)
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });
export async function onRequestPost({ request, env }) {
  let b;
  try { b = await request.json(); } catch { return json({ ok: false, error: "bad request" }, 400); }
  if (b.hp) return json({ ok: true }); // bot honeypot
  const fn = String(b.first_name || "").trim().slice(0, 60);
  const em = String(b.email || "").trim().toLowerCase().slice(0, 200);
  const wn = String(b.wall_name || "").trim().slice(0, 40);
  if (!fn || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em) || b.consent !== true) return json({ ok: false, error: "invalid" }, 400);
  if (!env.SIGNUPS) return json({ ok: false, error: "storage not ready" }, 503);
  const key = "signup:" + em;
  const prev = await env.SIGNUPS.get(key, "json");
  const rec = { created: (prev && prev.created) || new Date().toISOString(), updated: new Date().toISOString(), first_name: fn, email: em, wall_name: wn, wall_approved: false, consent: true, country: (request.cf && request.cf.country) || "" };
  await env.SIGNUPS.put(key, JSON.stringify(rec));
  return json({ ok: true });
}
export const onRequest = () => json({ ok: false, error: "method not allowed" }, 405);
