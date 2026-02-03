import { NextResponse } from "next/server";
import type { Retailer } from "@/lib/types";

const ALLOWED_RETAILERS: Retailer[] = ["myntra", "ajio", "flipkart", "amazon"];

export async function POST(
  request: Request,
  { params }: { params: { retailer: Retailer } }
) {
  const adminKey = request.headers.get("x-admin-key");
  if (!process.env.INGEST_ADMIN_KEY || adminKey !== process.env.INGEST_ADMIN_KEY) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!ALLOWED_RETAILERS.includes(params.retailer)) {
    return NextResponse.json({ error: "Retailer not supported" }, { status: 400 });
  }

  return NextResponse.json({
    status: "queued",
    retailer: params.retailer,
    message:
      "Run the CLI scraper to refresh data. Example: npm run scrape:amazon or npm run scrape:ajio"
  });
}
