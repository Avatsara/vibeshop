import { Product } from "./types";

function tokenize(value: string) {
  return value
    .toLowerCase()
    .split(/\s+/)
    .map((word) => word.replace(/[^a-z0-9]/g, ""))
    .filter(Boolean);
}

export function scoreProduct(product: Product, query: string) {
  const queryTokens = new Set(tokenize(query));
  const productTokens = tokenize(product.raw_text);

  let matchCount = 0;
  for (const token of productTokens) {
    if (queryTokens.has(token)) {
      matchCount += 1;
    }
  }

  const titleBoost = tokenize(product.title).some((token) => queryTokens.has(token))
    ? 0.2
    : 0;

  const brandBoost = product.brand && queryTokens.has(product.brand.toLowerCase()) ? 0.1 : 0;

  const score = matchCount / Math.max(queryTokens.size, 1) + titleBoost + brandBoost;
  return score;
}

export function rankProducts(products: Product[], query: string) {
  return [...products]
    .map((product) => ({ product, score: scoreProduct(product, query) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.product);
}
