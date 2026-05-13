/**
 * Reads .env and prints parsed host/port for DATABASE_URL and DIRECT_URL
 * (does not print passwords). Run: npm run check:db-url
 */
import { readFileSync, existsSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const envPath = join(root, ".env");

function loadEnv() {
  const o = {};
  if (!existsSync(envPath)) {
    console.error("Missing .env — copy .env.example to .env first.");
    process.exit(1);
  }
  for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const eq = t.indexOf("=");
    if (eq === -1) continue;
    const key = t.slice(0, eq).trim();
    let v = t.slice(eq + 1).trim();
    if (
      (v.startsWith('"') && v.endsWith('"')) ||
      (v.startsWith("'") && v.endsWith("'"))
    ) {
      v = v.slice(1, -1);
    }
    o[key] = v;
  }
  return o;
}

function check(name, url) {
  console.log(`\n--- ${name} ---`);
  if (!url) {
    console.log("(empty — set this in .env)");
    return;
  }
  // Parse as HTTP so URL() handles userinfo; scheme must be http(s)
  const normalized = url.replace(/^postgres(ql)?:\/\//i, "http://");
  try {
    const u = new URL(normalized);
    const port = u.port || "(empty — invalid for Supabase; expect 6543 or 5432)";
    console.log("Host:", u.hostname || "(missing)");
    console.log("Port:", port);
    console.log("User (decoded):", decodeURIComponent(u.username || ""));
    const path = u.pathname || "";
    console.log("Database path:", path || "(missing)");
    if (u.port && !/^\d{2,5}$/.test(u.port)) {
      console.error(">> Problem: port is not a plain number. Often caused by a ':' inside the password — encode it as %3A");
    }
    if (name === "DATABASE_URL" && u.port && u.port !== "6543") {
      console.warn(">> Tip: DATABASE_URL is usually the pooler on port 6543 (Supabase).");
    }
    if (name === "DIRECT_URL" && u.port && u.port !== "5432") {
      console.warn(">> Tip: DIRECT_URL is usually direct Postgres on port 5432.");
    }
    if (name === "DATABASE_URL" && /pooler\.supabase\.com/i.test(u.hostname)) {
      const qs = u.search || "";
      if (!/[?&]pgbouncer=true(?:&|$)/i.test(qs)) {
        console.error(
          ">> REQUIRED for Prisma + Supabase pooler: add ?pgbouncer=true (or &pgbouncer=true) to DATABASE_URL.",
        );
        console.error(
          '   Without it you get: prepared statement "s0" does not exist (Postgres 26000).',
        );
      }
    }
  } catch (e) {
    console.error("Parse error:", e.message);
    console.error(
      ">> Fix: copy URI from Supabase again, wrap the whole URL in double quotes in .env, and URL-encode special chars in the password (@ %40, : %3A, # %23, % %25).",
    );
  }
}

const env = loadEnv();
check("DATABASE_URL", env.DATABASE_URL);
check("DIRECT_URL", env.DIRECT_URL);
console.log("\nDone. If host/port look wrong, fix .env and run: npx prisma migrate dev\n");
