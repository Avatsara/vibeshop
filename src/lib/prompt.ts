import { PromptAttributes } from "./types";

const COLOR_WORDS = [
  "pastel",
  "black",
  "white",
  "gold",
  "silver",
  "champagne",
  "red",
  "pink",
  "beige"
];

const FABRIC_WORDS = [
  "satin",
  "silk",
  "georgette",
  "net",
  "chiffon",
  "organza",
  "velvet"
];

const OCCASION_WORDS = [
  "festive",
  "wedding",
  "party",
  "sangeet",
  "casual",
  "cocktail"
];

const GARMENT_WORDS = [
  "dress",
  "lehenga",
  "anarkali",
  "sari",
  "saree",
  "gown",
  "kurta"
];

export function parsePrompt(prompt: string): PromptAttributes {
  const lowered = prompt.toLowerCase();
  const style_keywords = lowered
    .split(/\s+/)
    .map((word) => word.replace(/[^a-z0-9]/g, ""))
    .filter(Boolean);

  const color = COLOR_WORDS.find((word) => lowered.includes(word));
  const fabric = FABRIC_WORDS.find((word) => lowered.includes(word));
  const occasion = OCCASION_WORDS.find((word) => lowered.includes(word));
  const garment_type = GARMENT_WORDS.find((word) => lowered.includes(word));

  const era = lowered.includes("2000") || lowered.includes("k3g")
    ? "early-2000s"
    : undefined;

  const silhouette = lowered.includes("flowy")
    ? "flowy"
    : lowered.includes("slim")
      ? "slim"
      : undefined;

  return {
    garment_type,
    era,
    silhouette,
    color,
    fabric,
    occasion,
    style_keywords
  };
}

export function buildSearchText(attributes: PromptAttributes, prompt: string) {
  const tokens = [
    attributes.garment_type,
    attributes.color,
    attributes.fabric,
    attributes.occasion,
    attributes.era,
    attributes.silhouette,
    ...attributes.style_keywords
  ].filter(Boolean);

  return tokens.join(" ").trim() || prompt;
}
