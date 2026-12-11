// POST /api/unlock  { name, email, agree, website (honeypot) } -> { id }
const { randomUUID } = require("crypto");
const M = require("../moderation.js");
const { db, readJson, send, sameOrigin, country, clean } = require("./_db");

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const GUIDELINES = "https://coder.com/docs/about/contributing/CODE_OF_CONDUCT";

module.exports = async (req, res) => {
  if (req.method !== "POST") return send(res, 405, { error: "method_not_allowed" });
  if (!sameOrigin(req)) return send(res, 403, { error: "forbidden" });
  const body = await readJson(req);
  if (!body) return send(res, 400, { error: "bad_json" });
  if (body.website) return send(res, 200, { id: randomUUID() }); // honeypot: pretend success, store nothing

  const name = clean(M.sanitize(body.name).value, 40);
  const email = clean(body.email, 254).toLowerCase();
  if (name.length < 2 || M.isInappropriate(name)) return send(res, 400, { error: "invalid_name" });
  if (!EMAIL.test(email)) return send(res, 400, { error: "invalid_email" });
  if (body.agree !== true) return send(res, 400, { error: "must_agree" });

  let pool;
  try { pool = await db(); } catch (e) { console.error("db init failed", e.message); return send(res, 500, { error: "db_unavailable" }); }
  if (!pool) return send(res, 503, { error: "not_configured" });

  try {
    // light rate limit: max 5 sign-ups per email per hour
    const { rows } = await pool.query("SELECT count(*)::int AS n FROM signups WHERE lower(email) = $1 AND created_at > now() - interval '1 hour'", [email]);
    if (rows[0].n >= 5) return send(res, 429, { error: "too_many" });
    const id = randomUUID();
    const page = clean(body.page, 300) || null;
    await pool.query(
      "INSERT INTO signups (id, name, email, agreed_guidelines, guidelines_url, country, page_url) VALUES ($1,$2,$3,true,$4,$5,$6)",
      [id, name, email, GUIDELINES, country(req), page]
    );
    return send(res, 200, { id });
  } catch (e) {
    console.error("unlock insert failed", e.message);
    return send(res, 500, { error: "save_failed" });
  }
};
