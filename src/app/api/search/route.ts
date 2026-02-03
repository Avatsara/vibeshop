import { NextResponse } from "next/server";
import { readCatalog } from "@/lib/store";
import { buildSearchText, parsePrompt } from "@/lib/prompt";
import { rankProducts } from "@/lib/search";
import type { SearchItem } from "@/lib/types";

const PAGE_SIZE_DEFAULT = 24;

export async function POST(request: Request) {
  const body = (await request.json()) as {
    prompt?: string;
    limit?: number;
    cursor?: string | null;
  };

  const prompt = body.prompt?.trim();
  if (!prompt || prompt.length < 3) {
    return NextResponse.json(
      { error: "Prompt is required." },
      { status: 400 }
    );
  }

  const limit = Math.min(body.limit ?? PAGE_SIZE_DEFAULT, 60);
  const offset = body.cursor
    ? Number.parseInt(Buffer.from(body.cursor, "base64").toString("utf-8"), 10)
    : 0;

  const attributes = parsePrompt(prompt);
  const searchText = buildSearchText(attributes, prompt);

  const catalog = await readCatalog();
  const ranked = rankProducts(catalog, searchText);
  const page = ranked.slice(offset, offset + limit);

  const items: SearchItem[] = page.map((product) => ({
    image_url: product.image_url,
    price: product.price,
    currency: product.currency,
    product_url: product.product_url
  }));

  const nextOffset = offset + page.length;
  const nextCursor =
    nextOffset < ranked.length
      ? Buffer.from(`${nextOffset}`, "utf-8").toString("base64")
      : null;

  return NextResponse.json({ items, next_cursor: nextCursor });
}
