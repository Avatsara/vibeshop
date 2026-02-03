import { chromium } from "playwright";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { readCatalog, writeCatalog } from "../src/lib/store";
import type { Product } from "../src/lib/types";
import { scrapeAmazon, scrapeAjio, setupPage } from "./scrapers";
import { promises as fs } from "fs";
import path from "path";

const DEFAULT_LIMIT = 40;
const STALE_WEEKS = 4;
const DELAY_MS = 1200;
const DATA_PATH = path.join(process.cwd(), "data", "catalog.json");

type SeedConfig = {
  amazon: string[];
  ajio: string[];
};

type CatalogEntry = Product & {
  first_seen?: string;
  last_seen?: string;
  missing_weeks?: number;
  text_embedding?: number[];
};

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function makeKey(product: Product) {
  return `${product.retailer}::${product.product_url}`;
}

function hashEmbed(text: string, dim = 64) {
  const vector = Array.from({ length: dim }, () => 0);
  const tokens = text
    .toLowerCase()
    .split(/\s+/)
    .map((token) => token.replace(/[^a-z0-9]/g, ""))
    .filter(Boolean);

  for (const token of tokens) {
    let hash = 0;
    for (let i = 0; i < token.length; i += 1) {
      hash = (hash * 31 + token.charCodeAt(i)) % 2147483647;
    }
    const index = hash % dim;
    vector[index] += 1;
  }

  const norm = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0)) || 1;
  return vector.map((value) => Number((value / norm).toFixed(6)));
}

function enrichProduct(product: Product, now: string): CatalogEntry {
  return {
    ...product,
    first_seen: now,
    last_seen: now,
    missing_weeks: 0,
    text_embedding: hashEmbed(product.raw_text)
  };
}

function mergeCatalog(existing: CatalogEntry[], incoming: Product[], now: string) {
  const byKey = new Map<string, CatalogEntry>();
  for (const item of existing) {
    byKey.set(makeKey(item), { ...item });
  }

  for (const product of incoming) {
    const key = makeKey(product);
    const current = byKey.get(key);
    if (!current) {
      byKey.set(key, enrichProduct(product, now));
      continue;
    }

    byKey.set(key, {
      ...current,
      ...product,
      last_seen: now,
      missing_weeks: 0,
      text_embedding: current.text_embedding ?? hashEmbed(product.raw_text)
    });
  }

  for (const [key, item] of byKey.entries()) {
    const seenThisRun = item.last_seen === now;
    if (!seenThisRun) {
      const missing = (item.missing_weeks ?? 0) + 1;
      if (missing >= STALE_WEEKS) {
        byKey.delete(key);
      } else {
        byKey.set(key, { ...item, missing_weeks: missing });
      }
    }
  }

  return Array.from(byKey.values());
}

async function loadSeeds(): Promise<SeedConfig> {
  const raw = await import("../data/seed-queries.json");
  return raw.default as SeedConfig;
}

async function main() {
  const seeds = await loadSeeds();
  const now = new Date().toISOString();
  const existing = (await readCatalog()) as CatalogEntry[];

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await setupPage(page);

  const incoming: Product[] = [];

  for (const query of seeds.amazon) {
    const batch = await scrapeAmazon(page, {
      retailer: "amazon",
      query,
      limit: DEFAULT_LIMIT
    });
    incoming.push(...batch);
    await sleep(DELAY_MS);
  }

  for (const query of seeds.ajio) {
    const batch = await scrapeAjio(page, {
      retailer: "ajio",
      query,
      limit: DEFAULT_LIMIT
    });
    incoming.push(...batch);
    await sleep(DELAY_MS);
  }

  await browser.close();

  const merged = mergeCatalog(existing, incoming, now);
  await writeCatalog(merged);

  console.log(`Ingested ${incoming.length} items. Catalog now ${merged.length} items.`);

  await uploadToR2();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

async function uploadToR2() {
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const bucket = process.env.R2_BUCKET;
  const publicBaseUrl = process.env.R2_PUBLIC_BASE_URL;

  if (!accountId || !accessKeyId || !secretAccessKey || !bucket || !publicBaseUrl) {
    console.log("R2 env not set. Skipping upload.");
    return;
  }

  const client = new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId, secretAccessKey }
  });

  const body = await fs.readFile(DATA_PATH);
  const key = "catalog.json";

  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: body,
      ContentType: "application/json",
      CacheControl: "no-cache"
    })
  );

  const publicUrl = `${publicBaseUrl.replace(/\\/$/, "")}/${key}`;
  console.log(`Uploaded catalog to ${publicUrl}`);
}
