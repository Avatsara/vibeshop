import type { Page } from "playwright";
import type { Product, Retailer } from "../src/lib/types";

export type ScrapeConfig = {
  retailer: Retailer;
  query: string;
  limit: number;
};

function sanitizePrice(value: string) {
  const cleaned = value.replace(/[^0-9]/g, "");
  return cleaned ? Number.parseInt(cleaned, 10) : null;
}

function normalizeProduct(partial: Omit<Product, "raw_text">): Product {
  const raw_text = [
    partial.title,
    partial.brand,
    partial.category,
    partial.color,
    partial.fabric,
    partial.pattern,
    partial.occasion,
    partial.fit,
    partial.length
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  return {
    ...partial,
    raw_text,
    availability: partial.availability ?? "in_stock"
  };
}

export async function setupPage(page: Page) {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.setExtraHTTPHeaders({
    "accept-language": "en-IN,en;q=0.9"
  });
}

export async function scrapeAmazon(page: Page, { query, limit }: ScrapeConfig) {
  const url = `https://www.amazon.in/s?k=${encodeURIComponent(query)}`;
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1500);

  const items = await page.evaluate(
    ({ limit }) => {
      const cards = Array.from(document.querySelectorAll("div.s-result-item"));
      const results: Array<{
        title: string;
        price: string | null;
        image: string | null;
        url: string | null;
      }> = [];

      for (const card of cards) {
        if (results.length >= limit) break;
        const title = card.querySelector("h2 span")?.textContent?.trim();
        const price = card.querySelector("span.a-price-whole")?.textContent?.trim() || null;
        const image = card.querySelector("img.s-image")?.getAttribute("src") || null;
        const url = card.querySelector("h2 a")?.getAttribute("href") || null;

        if (title && image && url) {
          results.push({ title, price, image, url });
        }
      }
      return results;
    },
    { limit }
  );

  return items
    .map((item, index) => {
      const parsedPrice = item.price ? sanitizePrice(item.price) : null;
      if (!parsedPrice || parsedPrice <= 0) return null;
      if (!item.image) return null;
      return normalizeProduct({
        id: `amazon-${index}-${Date.now()}`,
        retailer: "amazon",
        title: item.title,
        price: parsedPrice,
        currency: "INR",
        image_url: item.image,
        product_url: item.url?.startsWith("http")
          ? item.url
          : `https://www.amazon.in${item.url}`,
        raw_text: "",
        availability: "in_stock"
      });
    })
    .filter(Boolean) as Product[];
}

export async function scrapeAjio(page: Page, { query, limit }: ScrapeConfig) {
  const url = `https://www.ajio.com/search/?text=${encodeURIComponent(query)}`;
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1500);

  const items = await page.evaluate(
    ({ limit }) => {
      const cards = Array.from(document.querySelectorAll("div.item"));
      const results: Array<{
        title: string;
        price: string | null;
        image: string | null;
        url: string | null;
      }> = [];

      for (const card of cards) {
        if (results.length >= limit) break;
        const title = card.querySelector(".nameCls")?.textContent?.trim();
        const price = card.querySelector(".price")?.textContent?.trim() || null;
        const image = card.querySelector("img")?.getAttribute("src") || null;
        const url = card.querySelector("a")?.getAttribute("href") || null;

        if (title && image && url) {
          results.push({ title, price, image, url });
        }
      }
      return results;
    },
    { limit }
  );

  return items
    .map((item, index) => {
      const parsedPrice = item.price ? sanitizePrice(item.price) : null;
      if (!parsedPrice || parsedPrice <= 0) return null;
      if (!item.image) return null;
      return normalizeProduct({
        id: `ajio-${index}-${Date.now()}`,
        retailer: "ajio",
        title: item.title,
        price: parsedPrice,
        currency: "INR",
        image_url: item.image,
        product_url: item.url?.startsWith("http")
          ? item.url
          : `https://www.ajio.com${item.url}`,
        raw_text: "",
        availability: "in_stock"
      });
    })
    .filter(Boolean) as Product[];
}
