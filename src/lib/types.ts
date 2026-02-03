export type Retailer = "myntra" | "ajio" | "flipkart" | "amazon";

export type Product = {
  id: string;
  retailer: Retailer;
  title: string;
  brand?: string;
  price: number;
  currency: "INR";
  image_url: string;
  product_url: string;
  category?: string;
  gender?: string;
  color?: string;
  fabric?: string;
  pattern?: string;
  occasion?: string;
  fit?: string;
  length?: string;
  raw_text: string;
  first_seen?: string;
  last_seen?: string;
  missing_weeks?: number;
  text_embedding?: number[];
  availability: "in_stock" | "out_of_stock";
};

export type PromptAttributes = {
  garment_type?: string;
  era?: string;
  silhouette?: string;
  color?: string;
  fabric?: string;
  occasion?: string;
  style_keywords: string[];
};

export type SearchItem = {
  image_url: string;
  price: number;
  currency: "INR";
  product_url: string;
};

export type SearchResult = {
  items: SearchItem[];
  next_cursor?: string | null;
};
