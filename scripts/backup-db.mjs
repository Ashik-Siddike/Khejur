#!/usr/bin/env node
/**
 * Muslim Corner — Portable Supabase Snapshot Script
 * Usage:
 *   npm run db:backup
 *
 * Uses NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY from
 * `.env.local` (exports public catalog/settings/gifts/regions).
 * For private tables (orders, coupons, analytics), either download directly
 * from `/admin` -> Backup & Recovery, OR temporarily pass
 * SUPABASE_SERVICE_ROLE_KEY in your shell environment when running this script.
 */
import fs from "node:fs";
import path from "node:path";

function loadEnvLocal() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim();
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnvLocal();

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or key in .env.local.");
  process.exit(1);
}

const isFullBackup = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
const tables = isFullBackup
  ? [
      "mc_products",
      "mc_gift_presets",
      "mc_oasis_regions",
      "mc_coupons",
      "mc_settings",
      "mc_orders",
      "mc_analytics",
    ]
  : ["mc_products", "mc_gift_presets", "mc_oasis_regions", "mc_settings"];

async function fetchTable(name) {
  const res = await fetch(`${url}/rest/v1/${name}?select=*`, {
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
    },
  });
  if (!res.ok) {
    throw new Error(`${name}: HTTP ${res.status} ${await res.text()}`);
  }
  return res.json();
}

async function main() {
  const data = {};
  for (const t of tables) {
    data[t] = await fetchTable(t);
    console.log(`Fetched ${t}: ${data[t].length} rows`);
  }

  const dir = path.join(process.cwd(), "backups");
  fs.mkdirSync(dir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const out = path.join(dir, `mc-${isFullBackup ? "full" : "catalog"}-${stamp}.json`);

  fs.writeFileSync(
    out,
    JSON.stringify(
      {
        schema_version: "1.0.0",
        brand: "Muslim Corner",
        mode: isFullBackup ? "full" : "public_catalog_only",
        exported_at: new Date().toISOString(),
        source_supabase_host: url,
        tables: data,
      },
      null,
      2
    )
  );
  console.log(`Saved backup to: ${out}`);
  if (!isFullBackup) {
    console.log(
      "Tip: Download orders, coupons & analytics backups anytime via /admin -> Backup & Recovery."
    );
  }
}

main().catch((err) => {
  console.error("Backup failed:", err);
  process.exit(1);
});
