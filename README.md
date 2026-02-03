# VibeShop

A vibe-driven shopping MVP built with Next.js. Type a style prompt and get a grid of product images + prices.

## Quick start

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Current behavior
- Uses a local JSON catalog in `data/catalog.json`
- `/api/search` parses the prompt, builds a search query, and ranks products
- `/api/ingest/:retailer` is stubbed and requires `INGEST_ADMIN_KEY`

## Scraping (best-effort MVP)
This MVP includes a Playwright-based scraper for Amazon.in and Ajio. Scraping is fragile and may break if sites change.

Run a scrape and populate the catalog:
```bash
npm install
npm run scrape:amazon
# or
npm run scrape:ajio
```

## Weekly refresh (seeded catalog)
Run the curated seed queries and refresh the catalog (includes de-dup + stale cleanup):
```bash
npm run refresh:catalog
```

## Split deployment (Vercel + Render + R2)
**Vercel (UI + /api/search)**
- Set `CATALOG_URL` to your public R2 URL, e.g. `https://<public-base>/catalog.json`

**Render (scraper)**
- Deploy `render.yaml`
- Set env vars:
  - `R2_ACCOUNT_ID`
  - `R2_ACCESS_KEY_ID`
  - `R2_SECRET_ACCESS_KEY`
  - `R2_BUCKET`
  - `R2_PUBLIC_BASE_URL` (base URL that serves public files)

Cron schedule runs weekly at Sunday 3am (server timezone) and uploads `catalog.json` to R2.

## Next integrations
1. Wire affiliate APIs for Myntra, Ajio, Flipkart, Amazon.in
2. Store products in Postgres + pgvector
3. Replace mock ranker with hybrid BM25 + vector search
4. Generate embeddings at ingest time

## Environment variables
- `INGEST_ADMIN_KEY` - required for ingestion endpoint
