import { chromium } from "playwright";
import { writeCatalog } from "../src/lib/store";
import type { Product, Retailer } from "../src/lib/types";
import { scrapeAmazon, scrapeAjio, setupPage } from "./scrapers";

const DEFAULT_LIMIT = 30;

async function run() {
  const retailer = (process.argv[2] ?? "amazon") as Retailer;
  const query = process.argv[3] ?? "ethnic dresses";
  const limit = Number.parseInt(process.argv[4] ?? `${DEFAULT_LIMIT}`, 10);

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await setupPage(page);

  let products: Product[] = [];
  if (retailer === "amazon") {
    products = await scrapeAmazon(page, { retailer, query, limit });
  } else if (retailer === "ajio") {
    products = await scrapeAjio(page, { retailer, query, limit });
  } else {
    await browser.close();
    throw new Error("Only amazon and ajio are wired in this MVP.");
  }

  await browser.close();
  await writeCatalog(products);
  console.log(`Saved ${products.length} products to data/catalog.json`);
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
