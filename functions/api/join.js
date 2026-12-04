// Founding Party sign-ups -> Cloudflare D1 (binding: DB)
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });
export async function onRequestPost({ request, env }) {
  let b;
  try { b = await request.json(); } catch { return json({ ok: false, error: "bad request" }, 400); }
  if (b.hp) return json({ ok: true }); // bot honeypot
  const fn = String(b.first_name || "").trim().slice(0, 60);
  const em = String(b.email || "").trim().toLowerCase().slice(0, 200);
  const wn = String(b.wall_name || "").trim().slice(0, 40);
  if (!fn || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em) || b.consent !== true) return json({ ok: false, error: "invalid" }, 400);
  if (!env.DB) return json({ ok: false, error: "storage not ready" }, 503);
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS signups (id INTEGER PRIMARY KEY AUTOINCREMENT, created TEXT NOT NULL, first_name TEXT, email TEXT UNIQUE, wall_name TEXT, wall_approved INTEGER DEFAULT 0, consent INTEGER, country TEXT)").run();
  await env.DB.prepare("INSERT INTO signups (created, first_name, email, wall_name, consent, country) VALUES (?1, ?2, ?3, ?4, 1, ?5) ON CONFLICT(email) DO UPDATE SET first_name = excluded.first_name, wall_name = excluded.wall_name")
    .bind(new Date().toISOString(), fn, em, wn, (request.cf && request.cf.country) || "").run();
  return json({ ok: true });
}
export const onRequest = () => json({ ok: false, error: "method not allowed" }, 405);
