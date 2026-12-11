// GET /api/admin                     -> password-protected HTML view of sign-ups and badges
// GET /api/admin?format=csv&table=signups|badges -> CSV export
// POST /api/admin (form: delete_email) -> delete everything stored for that email (privacy requests)
// Auth: HTTP Basic, any username, password = ADMIN_PASSWORD env var.
const { timingSafeEqual } = require("crypto");
const { db, send } = require("./_db");

const RETENTION_DAYS = Math.max(30, parseInt(process.env.RETENTION_DAYS || "365", 10) || 365);

function authorized(req) {
  const want = process.env.ADMIN_PASSWORD || "";
  if (want.length < 12) return false;
  const m = /^Basic\s+(.+)$/i.exec(req.headers.authorization || "");
  if (!m) return false;
  const pass = Buffer.from(m[1], "base64").toString("utf8").split(":").slice(1).join(":");
  const a = Buffer.from(pass), b = Buffer.from(want);
  return a.length === b.length && timingSafeEqual(a, b);
}

const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const csvCell = (v) => {
  let s = Array.isArray(v) ? v.join("; ") : v instanceof Date ? v.toISOString() : String(v == null ? "" : v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // block spreadsheet formula injection
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
};

function readForm(req) {
  return new Promise((resolve) => {
    let d = ""; req.on("data", (c) => { d += c; if (d.length > 5000) req.destroy(); });
    req.on("end", () => resolve(new URLSearchParams(d))); req.on("error", () => resolve(new URLSearchParams()));
  });
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Robots-Tag", "noindex");
  if (!process.env.ADMIN_PASSWORD) return send(res, 503, { error: "ADMIN_PASSWORD not set" });
  if (!authorized(req)) {
    res.statusCode = 401;
    res.setHeader("WWW-Authenticate", 'Basic realm="HomeLab badge admin", charset="UTF-8"');
    return res.end("Authentication required");
  }
  let pool;
  try { pool = await db(); } catch (e) { return send(res, 500, { error: "db_unavailable" }); }
  if (!pool) return send(res, 503, { error: "DATABASE_URL not set" });

  // retention: drop records older than RETENTION_DAYS
  await pool.query(`DELETE FROM badges WHERE created_at < now() - ($1 || ' days')::interval`, [RETENTION_DAYS]);
  await pool.query(`DELETE FROM signups WHERE created_at < now() - ($1 || ' days')::interval`, [RETENTION_DAYS]);

  let notice = "";
  if (req.method === "POST") {
    const form = req.body && typeof req.body === "object" ? new URLSearchParams(req.body) : await readForm(req);
    const email = String(form.get("delete_email") || "").trim().toLowerCase();
    if (email) {
      const r = await pool.query("DELETE FROM signups WHERE lower(email) = $1", [email]);
      notice = `Deleted ${r.rowCount} sign-up(s) and their badges for ${email}.`;
    }
  }

  const url = new URL(req.url, "http://x");
  const signupsQ = `SELECT s.created_at, s.name, s.email, s.agreed_guidelines, s.country,
      (SELECT count(*) FROM badges b WHERE b.signup_id = s.id)::int AS badges, s.id
    FROM signups s ORDER BY s.created_at DESC LIMIT 5000`;
  const badgesQ = `SELECT b.created_at, coalesce(s.email, '') AS email, b.name, b.github, b.infrastructure, b.hardware, b.why,
      b.badge_no, b.had_photo, b.country
    FROM badges b LEFT JOIN signups s ON s.id = b.signup_id ORDER BY b.created_at DESC LIMIT 5000`;

  if (url.searchParams.get("format") === "csv") {
    const table = url.searchParams.get("table") === "badges" ? "badges" : "signups";
    const { rows, fields } = await pool.query(table === "badges" ? badgesQ : signupsQ);
    const cols = fields.map((f) => f.name);
    const out = [cols.join(",")].concat(rows.map((r) => cols.map((c) => csvCell(r[c])).join(","))).join("\n");
    res.statusCode = 200;
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="homelab-${table}-${new Date().toISOString().slice(0, 10)}.csv"`);
    return res.end("\uFEFF" + out);
  }

  const [s, b, stats] = await Promise.all([
    pool.query(signupsQ.replace("LIMIT 5000", "LIMIT 200")),
    pool.query(badgesQ.replace("LIMIT 5000", "LIMIT 200")),
    pool.query(`SELECT (SELECT count(*) FROM signups)::int AS signups, (SELECT count(*) FROM badges)::int AS badges,
      (SELECT count(*) FROM signups WHERE created_at > now() - interval '7 days')::int AS signups_7d,
      (SELECT coalesce(json_agg(t), '[]') FROM (SELECT w AS why, count(*)::int AS n FROM badges, unnest(why) w GROUP BY w ORDER BY n DESC) t) AS why`),
  ]);
  const table = (rows, cols) => `<table><thead><tr>${cols.map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${
    rows.map((r) => `<tr>${cols.map((c) => `<td>${esc(Array.isArray(r[c]) ? r[c].join(", ") : r[c] instanceof Date ? r[c].toISOString().replace("T", " ").slice(0, 16) + " UTC" : r[c])}</td>`).join("")}</tr>`).join("")
  }</tbody></table>`;
  const st = stats.rows[0];
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>HomeLab badge admin</title><style>
body{margin:0;padding:32px;background:#090b0b;color:#fff;font:14px/1.45 system-ui,sans-serif}h1{margin:0 0 4px}h2{margin:32px 0 8px}
.muted{color:#8d8a93}.stats{display:flex;gap:16px;flex-wrap:wrap;margin:16px 0}.stat{background:#18171a;border:1px solid #2f2d33;border-radius:12px;padding:12px 16px}
.stat b{display:block;font-size:24px}a{color:#ff8067}table{border-collapse:collapse;width:100%;background:#18171a}th,td{border-bottom:1px solid #2f2d33;padding:6px 8px;text-align:left;vertical-align:top}
th{color:#ff8067;font-weight:600;position:sticky;top:0;background:#18171a}.wrap{overflow:auto;max-height:60vh;border:1px solid #2f2d33;border-radius:12px}
form{margin-top:24px;display:flex;gap:8px;align-items:center}input{background:#18171a;border:1px solid #2f2d33;color:#fff;padding:8px;border-radius:8px;min-width:260px}
button{background:#a13000;color:#fff;border:0;padding:9px 14px;border-radius:8px;cursor:pointer}.notice{background:#1f3a1f;padding:8px 12px;border-radius:8px}
</style></head><body>
<h1>Coder HomeLab badge submissions</h1><p class="muted">Records older than ${RETENTION_DAYS} days are deleted automatically. Photos are never stored.</p>
${notice ? `<p class="notice">${esc(notice)}</p>` : ""}
<div class="stats"><div class="stat"><b>${st.signups}</b>sign-ups</div><div class="stat"><b>${st.signups_7d}</b>sign-ups (7 days)</div><div class="stat"><b>${st.badges}</b>badges downloaded</div>
${st.why.map((w) => `<div class="stat"><b>${w.n}</b>${esc(w.why)}</div>`).join("")}</div>
<h2>Sign-ups</h2><p><a href="?format=csv&table=signups">Download CSV</a> <span class="muted">(latest 200 shown)</span></p>
<div class="wrap">${table(s.rows, ["created_at", "name", "email", "agreed_guidelines", "country", "badges"])}</div>
<h2>Badges downloaded</h2><p><a href="?format=csv&table=badges">Download CSV</a> <span class="muted">(latest 200 shown)</span></p>
<div class="wrap">${table(b.rows, ["created_at", "email", "name", "github", "infrastructure", "hardware", "why", "badge_no", "had_photo", "country"])}</div>
<form method="post" onsubmit="return confirm('Delete all data for this email?')"><label for="d">Privacy request, delete everything for:</label><input id="d" name="delete_email" type="email" placeholder="email@example.com" required><button>Delete</button></form>
</body></html>`;
  res.statusCode = 200;
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'");
  return res.end(html);
};
