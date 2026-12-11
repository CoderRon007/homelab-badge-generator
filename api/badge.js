// POST /api/badge  { signupId, name, github, infrastructure, hardware, why[], badgeNo, hadPhoto } -> { ok }
// Called when someone downloads a badge. The photo itself is never sent.
const M = require("../moderation.js");
const { db, readJson, send, sameOrigin, country, clean } = require("./_db");

const WHY = new Set(["Control", "Learning", "Customization", "Privacy", "Mastery", "Experimentation"]);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

module.exports = async (req, res) => {
  if (req.method !== "POST") return send(res, 405, { error: "method_not_allowed" });
  if (!sameOrigin(req)) return send(res, 403, { error: "forbidden" });
  const b = await readJson(req);
  if (!b) return send(res, 400, { error: "bad_json" });

  const field = (v, max) => { const t = clean(M.sanitize(v).value, max); return t && !M.isInappropriate(t) ? t : null; };
  const github = clean(M.sanitize(b.github, { github: true }).value, 39) || null;
  const why = Array.isArray(b.why) ? [...new Set(b.why.filter((w) => WHY.has(w)))] : [];
  const signupId = UUID.test(String(b.signupId || "")) ? b.signupId : null;
  if (!signupId) return send(res, 400, { error: "missing_signup" });

  let pool;
  try { pool = await db(); } catch (e) { console.error("db init failed", e.message); return send(res, 500, { error: "db_unavailable" }); }
  if (!pool) return send(res, 503, { error: "not_configured" });

  try {
    const r = await pool.query(
      `INSERT INTO badges (signup_id, name, github, infrastructure, hardware, why, badge_no, had_photo, country)
       SELECT id, $2, $3, $4, $5, $6, $7, $8, $9 FROM signups WHERE id = $1`,
      [signupId, field(b.name, 40), github, field(b.infrastructure, 80), field(b.hardware, 80), why,
       /^HL-\d{5}$/.test(String(b.badgeNo || "")) ? b.badgeNo : null, b.hadPhoto === true, country(req)]
    );
    if (!r.rowCount) return send(res, 400, { error: "unknown_signup" });
    return send(res, 200, { ok: true });
  } catch (e) {
    console.error("badge insert failed", e.message);
    return send(res, 500, { error: "save_failed" });
  }
};
