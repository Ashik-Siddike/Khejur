#!/usr/bin/env node
/**
 * Uploads all 10 rendered cultivar WebP images from `_assets_raw/variety_renders/`
 * directly to Cloudinary (`muslim-corner/varieties/<id>`) using signed SHA-1 REST API.
 * Reads credentials strictly from `.env.local` (never hardcodes secrets).
 */
import crypto from "node:crypto";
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

const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
const apiKey = process.env.CLOUDINARY_API_KEY;
const apiSecret = process.env.CLOUDINARY_API_SECRET;

if (!cloudName || !apiKey || !apiSecret) {
  console.error("Missing Cloudinary env vars in .env.local");
  process.exit(1);
}

const SLUGS = [
  "ajwa",
  "medjool",
  "sukkari",
  "safawi",
  "mabroom",
  "anbara",
  "sagai",
  "khalas",
  "mazafati",
  "zahidi",
];

async function uploadOne(slug) {
  const filePath = path.join(
    process.cwd(),
    "_assets_raw",
    "variety_renders",
    `${slug}.webp`
  );
  if (!fs.existsSync(filePath)) {
    throw new Error(`Missing render file: ${filePath}`);
  }
  const bytes = fs.readFileSync(filePath);
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = "muslim-corner/varieties";
  const publicId = slug;

  const toSign = `folder=${folder}&overwrite=true&public_id=${publicId}&timestamp=${timestamp}${apiSecret}`;
  const signature = crypto.createHash("sha1").update(toSign).digest("hex");

  const form = new FormData();
  form.append("file", `data:image/webp;base64,${bytes.toString("base64")}`);
  form.append("api_key", apiKey);
  form.append("timestamp", String(timestamp));
  form.append("signature", signature);
  form.append("folder", folder);
  form.append("public_id", publicId);
  form.append("overwrite", "true");

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    { method: "POST", body: form }
  );
  const data = await res.json();
  if (!res.ok || data.error) {
    throw new Error(`${slug}: ${data?.error?.message || res.status}`);
  }
  return data.secure_url;
}

async function main() {
  const results = {};
  for (const slug of SLUGS) {
    const url = await uploadOne(slug);
    results[slug] = url;
    console.log(`UPLOADED ${slug} -> ${url}`);
  }

  const outJson = path.join(process.cwd(), "_assets_raw", "cloudinary_urls.json");
  fs.writeFileSync(outJson, JSON.stringify(results, null, 2));
  console.log(`\nSaved mapping: ${outJson}`);
}

main().catch((err) => {
  console.error("Upload failed:", err);
  process.exit(1);
});
