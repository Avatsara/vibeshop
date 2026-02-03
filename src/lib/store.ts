import { promises as fs } from "fs";
import path from "path";
import { mockCatalog } from "./catalog";
import type { Product } from "./types";

const DATA_PATH = path.join(process.cwd(), "data", "catalog.json");

export async function readCatalog(): Promise<Product[]> {
  try {
    const remoteUrl = process.env.CATALOG_URL;
    if (remoteUrl) {
      const response = await fetch(remoteUrl, { cache: "no-store" });
      if (response.ok) {
        const parsed = (await response.json()) as Product[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    }

    const raw = await fs.readFile(DATA_PATH, "utf-8");
    const parsed = JSON.parse(raw) as Product[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return mockCatalog;
    }
    return parsed;
  } catch (error) {
    return mockCatalog;
  }
}

export async function writeCatalog(products: Product[]) {
  await fs.mkdir(path.dirname(DATA_PATH), { recursive: true });
  await fs.writeFile(DATA_PATH, JSON.stringify(products, null, 2), "utf-8");
}
