#!/usr/bin/env node

// ─── Appwrite Load Test ──────────────────────────────────────────────────────
// Simulates login → list favourites → create → delete → logout.
// Does NOT call Spoonacular — safe for free-tier API quota.
// Usage:
//   node scripts/loadtest.mjs --users test@a.com:pass123 --concurrency 2 --iterations 5
//
// Login/logout happen ONCE per user; all iterations reuse the same session.

import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

// ── Parse .env ──────────────────────────────────────────────────────────────
const ROOT = dirname(fileURLToPath(import.meta.url)) + "/..";
const env = Object.fromEntries(
  readFileSync(resolve(ROOT, ".env"), "utf-8")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"))
    .map((l) => {
      const idx = l.indexOf("=");
      if (idx === -1) return null;
      return [l.slice(0, idx).trim(), l.slice(idx + 1).trim().replace(/^"|"$/g, "")];
    })
    .filter(Boolean)
);

const PROJECT_ID = env.NEXT_PUBLIC_APPWRITE_PROJECT_ID;
const ENDPOINT   = env.NEXT_PUBLIC_APPWRITE_ENDPOINT;
const DB_ID      = env.NEXT_PUBLIC_APPWRITE_DATABASE_ID;
const FAVS_COL   = env.NEXT_PUBLIC_APPWRITE_FAVOURITES_COLLECTION_ID;

if (!PROJECT_ID || !ENDPOINT || !DB_ID || !FAVS_COL) {
  console.error("❌ Faltan variables de Appwrite en .env");
  process.exit(1);
}

// ── CLI args ────────────────────────────────────────────────────────────────
const args = Object.fromEntries(
  process.argv.slice(2).map((a, i, arr) => {
    if (!a.startsWith("--")) return null;
    const eq = a.indexOf("=");
    if (eq !== -1) return [a.slice(2, eq), a.slice(eq + 1)];
    return [a.slice(2), arr[i + 1]];
  }).filter(Boolean)
);

const CONCURRENCY = Math.max(1, Number(args.concurrency ?? 2));
const ITERATIONS  = Math.max(1, Number(args.iterations ?? 3));

let testUsers = (args.users ?? env.TEST_USERS ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean)
  .map((s) => {
    const [email, password] = s.split(":");
    return { email, password };
  });

if (testUsers.length === 0) {
  console.error("❌ No hay usuarios de prueba. Pasa --users o define TEST_USERS en .env");
  console.error("   Formato: --users user1@x.com:pass1,user2@x.com:pass2");
  process.exit(1);
}

// ── Stats tracking ──────────────────────────────────────────────────────────
const stats = {
  login:     { ok: 0, fail: 0, ms: [] },
  listFavs:  { ok: 0, fail: 0, ms: [] },
  createFav: { ok: 0, fail: 0, ms: [] },
  deleteFav: { ok: 0, fail: 0, ms: [] },
  logout:    { ok: 0, fail: 0, ms: [] },
};

function ms() { return performance.now(); }

const BASE_HEADERS = {
  "X-Appwrite-Project":      PROJECT_ID,
  "X-Appwrite-Response-Format": "1.8.0",
  "Content-Type":            "application/json",
};

// ── One user: login once → N iterations of ops → logout once ────────────────
async function runUser(user) {
  // ── Login (once) ──────────────────────────────────────────────────────────
  let cookie = "";
  let appwriteUserId = "";

  {
    const t0 = ms();
    try {
      const res = await fetch(`${ENDPOINT}/account/sessions/email`, {
        method: "POST",
        headers: BASE_HEADERS,
        body: JSON.stringify({ email: user.email, password: user.password }),
      });
      const elapsed = ms() - t0;
      if (res.ok) {
        const setCookie = res.headers.get("set-cookie") ?? "";
        cookie = setCookie.split(";")[0];
        const body = await res.json();
        appwriteUserId = body.userId;
        stats.login.ok++;
        stats.login.ms.push(elapsed);
      } else {
        stats.login.fail++;
        console.error(`  ✗ login ${user.email}: ${res.status}`);
        return;
      }
    } catch (e) {
      stats.login.fail++;
      console.error(`  ✗ login ${user.email}: ${e.message}`);
      return;
    }
  }

  const SESSION_HEADERS = { ...BASE_HEADERS, Cookie: cookie };

  // ── N iterations of operations ────────────────────────────────────────────
  for (let iter = 0; iter < ITERATIONS; iter++) {
    let createdDocId = null;

    // List
    {
      const t0 = ms();
      try {
        const res = await fetch(
          `${ENDPOINT}/databases/${DB_ID}/collections/${FAVS_COL}/documents?queries[0]=limit(1)`,
          { headers: SESSION_HEADERS }
        );
        const elapsed = ms() - t0;
        if (res.ok) stats.listFavs.ok++;
        else        stats.listFavs.fail++;
        stats.listFavs.ms.push(elapsed);
      } catch (e) {
        stats.listFavs.fail++;
        console.error(`  ✗ listFavs ${user.email}: ${e.message}`);
      }
    }

    // Create
    {
      const t0 = ms();
      try {
        const res = await fetch(
          `${ENDPOINT}/databases/${DB_ID}/collections/${FAVS_COL}/documents`,
          {
            method: "POST",
            headers: SESSION_HEADERS,
            body: JSON.stringify({
              documentId: "unique()",
              data: {
                recipeId: String(Math.floor(Math.random() * 900000) + 100000),
                title: "Load Test Recipe",
                image: "https://img.spoonacular.com/recipes/123-312x231.jpg",
                userId: appwriteUserId,
              },
              permissions: [
                `read("user:${appwriteUserId}")`,
                `update("user:${appwriteUserId}")`,
                `delete("user:${appwriteUserId}")`,
              ],
            }),
          }
        );
        const elapsed = ms() - t0;
        if (res.ok) {
          stats.createFav.ok++;
          const body = await res.json();
          createdDocId = body.$id;
        } else {
          stats.createFav.fail++;
        }
        stats.createFav.ms.push(elapsed);
      } catch (e) {
        stats.createFav.fail++;
        console.error(`  ✗ createFav ${user.email}: ${e.message}`);
      }
    }

    // Delete
    if (createdDocId) {
      const t0 = ms();
      try {
        const res = await fetch(
          `${ENDPOINT}/databases/${DB_ID}/collections/${FAVS_COL}/documents/${createdDocId}`,
          { method: "DELETE", headers: SESSION_HEADERS }
        );
        const elapsed = ms() - t0;
        if (res.ok) stats.deleteFav.ok++;
        else        stats.deleteFav.fail++;
        stats.deleteFav.ms.push(elapsed);
      } catch (e) {
        stats.deleteFav.fail++;
        console.error(`  ✗ deleteFav ${user.email}: ${e.message}`);
      }
    }
  }

  // ── Logout (once) ─────────────────────────────────────────────────────────
  {
    const t0 = ms();
    try {
      const res = await fetch(`${ENDPOINT}/account/sessions/current`, {
        method: "DELETE",
        headers: SESSION_HEADERS,
      });
      const elapsed = ms() - t0;
      if (res.ok) stats.logout.ok++;
      else        stats.logout.fail++;
      stats.logout.ms.push(elapsed);
    } catch (e) {
      stats.logout.fail++;
      console.error(`  ✗ logout ${user.email}: ${e.message}`);
    }
  }
}

// ── Stats helpers ────────────────────────────────────────────────────────────
function avg(arr)     { return arr.length ? (arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(1) : "—"; }
function pctl(arr, p) {
  if (arr.length === 0) return "—";
  const s = [...arr].sort((a, b) => a - b);
  return s[Math.max(0, Math.ceil((p / 100) * s.length) - 1)].toFixed(1);
}
function max(arr)     { return arr.length ? Math.max(...arr).toFixed(1) : "—"; }

function printTable(op, label) {
  const s = stats[op];
  const durMs = s.ms.reduce((a, b) => a + b, 0);
  console.log(
    `  ${label.padEnd(22)} ` +
    `ok=${String(s.ok).padStart(4)}  ` +
    `fail=${String(s.fail).padStart(3)}  ` +
    `avg=${String(avg(s.ms)).padStart(6)}ms  ` +
    `p95=${String(pctl(s.ms, 95)).padStart(6)}ms  ` +
    `p99=${String(pctl(s.ms, 99)).padStart(6)}ms  ` +
    `max=${String(max(s.ms)).padStart(6)}ms`
  );
}

// ── Main ────────────────────────────────────────────────────────────────────
async function main() {
  console.log(`\n🚀  Appwrite Load Test`);
  console.log(`    Users:        ${testUsers.length}`);
  console.log(`    Concurrency:  ${CONCURRENCY}`);
  console.log(`    Iterations:   ${ITERATIONS} per user`);
  console.log(`    Endpoint:     ${ENDPOINT}\n`);

  const tStart = ms();
  let batch = 0;
  const totalBatches = Math.ceil(testUsers.length / CONCURRENCY);

  for (let i = 0; i < testUsers.length; i += CONCURRENCY) {
    batch++;
    const group = testUsers.slice(i, i + CONCURRENCY);
    process.stdout.write(`  batch ${batch}/${totalBatches} (${group.map((u) => u.email).join(", ")})  \r`);
    await Promise.all(group.map((u) => runUser(u)));
  }

  const totalSec = (ms() - tStart) / 1000;

  console.log(`\n\n📊  Results (${totalSec.toFixed(1)}s total)\n`);

  printTable("login",     "Login");
  printTable("listFavs",  "List favourites");
  printTable("createFav", "Create favourite");
  printTable("deleteFav", "Delete favourite");
  printTable("logout",    "Logout");

  const allMs = [].concat(
    stats.login.ms, stats.listFavs.ms,
    stats.createFav.ms, stats.deleteFav.ms, stats.logout.ms
  );
  console.log(`\n  All operations  ${allMs.length} total  avg=${avg(allMs)}ms  p95=${pctl(allMs, 95)}ms  p99=${pctl(allMs, 99)}ms  max=${max(allMs)}ms`);
  console.log(`  Overall RPS:    ${(allMs.length / totalSec).toFixed(1)} req/s\n`);
}

main().catch((e) => { console.error("Fatal:", e); process.exit(1); });
