// Shared Postgres helpers (files starting with _ are not exposed as routes on Vercel).
const { Pool } = require("pg");

const url = process.env.DATABASE_URL || process.env.POSTGRES_URL || "";
let pool = null;
let ready = null;

function getPool() {
  if (!url) return null;
  if (!pool) {
    const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
    pool = new Pool({ connectionString: url, max: 3, ssl: local ? false : { rejectUnauthorized: false } });
  }
  return pool;
}

async function db() {
  const p = getPool();
  if (!p) return null;
  if (!ready) {
    ready = p.query(`
      CREATE TABLE IF NOT EXISTS signups (
        id uuid PRIMARY KEY,
        created_at timestamptz NOT NULL DEFAULT now(),
        name text NOT NULL,
        email text NOT NULL,
        agreed_guidelines boolean NOT NULL,
        guidelines_url text,
        country text,
        page_url text
      );
      CREATE INDEX IF NOT EXISTS signups_created_idx ON signups (created_at DESC);
      CREATE INDEX IF NOT EXISTS signups_email_idx ON signups (lower(email));
      CREATE TABLE IF NOT EXISTS badges (
        id bigserial PRIMARY KEY,
        created_at timestamptz NOT NULL DEFAULT now(),
        signup_id uuid REFERENCES signups(id) ON DELETE CASCADE,
        name text,
        github text,
        infrastructure text,
        hardware text,
        why text[] NOT NULL DEFAULT '{}',
        badge_no text,
        had_photo boolean NOT NULL DEFAULT false,
        country text
      );
      CREATE INDEX IF NOT EXISTS badges_created_idx ON badges (created_at DESC);
    `).catch((e) => { ready = null; throw e; });
  }
  await ready;
  return p;
}

function readJson(req) {
  if (req.body && typeof req.body === "object") return Promise.resolve(req.body);
  if (typeof req.body === "string") { try { return Promise.resolve(JSON.parse(req.body)); } catch { return Promise.resolve(null); } }
  return new Promise((resolve) => {
    let data = "";
    req.on("data", (c) => { data += c; if (data.length > 20000) req.destroy(); });
    req.on("end", () => { try { resolve(JSON.parse(data || "{}")); } catch { resolve(null); } });
    req.on("error", () => resolve(null));
  });
}

function send(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}

// Same-origin only: browsers send Origin on POST; reject other sites posting into the database.
function sameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true; // non-browser clients; still validated below
  try { return new URL(origin).host === req.headers.host; } catch { return false; }
}

const country = (req) => String(req.headers["x-vercel-ip-country"] || "").slice(0, 2) || null;
const clean = (v, max) => String(v == null ? "" : v).trim().replace(/\s+/g, " ").slice(0, max);

module.exports = { db, readJson, send, sameOrigin, country, clean };
