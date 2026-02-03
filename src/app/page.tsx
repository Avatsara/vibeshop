"use client";

import { useMemo, useState } from "react";

const SUGGESTIONS = [
  "dresses like Kareena Kapoor Khan in Kabhi Khushi Kabhie Gham",
  "pastel embroidered lehenga for sangeet night",
  "minimal black satin slip dress for a dinner date"
];

type SearchItem = {
  image_url: string;
  price: number;
  currency: string;
  product_url: string;
};

type SearchResponse = {
  items: SearchItem[];
  next_cursor?: string | null;
};

export default function Home() {
  const [prompt, setPrompt] = useState("");
  const [items, setItems] = useState<SearchItem[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSearch = prompt.trim().length > 3 && !loading;

  const sampleHint = useMemo(() => {
    return SUGGESTIONS[Math.floor(Math.random() * SUGGESTIONS.length)];
  }, []);

  const runSearch = async (nextCursor?: string | null) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          limit: 24,
          cursor: nextCursor ?? null
        })
      });

      if (!response.ok) {
        throw new Error("Search failed. Try again.");
      }

      const data = (await response.json()) as SearchResponse;
      if (nextCursor) {
        setItems((prev) => [...prev, ...data.items]);
      } else {
        setItems(data.items);
      }
      setCursor(data.next_cursor ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen vibe-gradient">
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 grid-mask opacity-20" />
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 pb-16 pt-16">
          <div className="flex flex-col gap-5">
            <p className="text-sm uppercase tracking-[0.3em] text-moss">Vibe-driven shopping</p>
            <h1 className="font-display text-4xl font-semibold leading-tight text-ink sm:text-5xl">
              Describe the vibe. Get the look.
            </h1>
            <p className="max-w-2xl text-lg text-ink/70">
              Type a style prompt and get instant, shoppable results from across India&apos;s top fashion sites.
              Results show only the image and the price — nothing else.
            </p>
          </div>

          <div className="flex w-full flex-col gap-3 rounded-3xl bg-white/80 p-4 shadow-card backdrop-blur">
            <div className="flex flex-col gap-3 md:flex-row">
              <input
                value={prompt}
                onChange={(event) => setPrompt(event.target.value)}
                placeholder={sampleHint}
                className="w-full flex-1 rounded-2xl border border-ink/10 bg-white px-4 py-3 text-base text-ink shadow-sm focus:border-ember focus:outline-none"
              />
              <button
                disabled={!canSearch}
                onClick={() => runSearch(null)}
                className="rounded-2xl bg-ember px-6 py-3 font-semibold text-white transition hover:bg-ink disabled:cursor-not-allowed disabled:bg-ink/30"
              >
                {loading ? "Searching..." : "Find the vibe"}
              </button>
            </div>
            <div className="flex flex-wrap gap-2 text-sm text-ink/60">
              {SUGGESTIONS.map((item) => (
                <button
                  key={item}
                  onClick={() => setPrompt(item)}
                  className="rounded-full border border-ink/10 px-3 py-1 transition hover:border-ink/30"
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          {error ? (
            <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
              {error}
            </div>
          ) : null}
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-6 pb-24">
        {items.length === 0 ? (
          <div className="rounded-3xl border border-ink/10 bg-white/70 px-6 py-10 text-center text-ink/60">
            Start with a vibe prompt to see product images and prices here.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {items.map((item) => (
              <a
                key={`${item.product_url}-${item.price}`}
                href={item.product_url}
                target="_blank"
                rel="noreferrer"
                className="group relative overflow-hidden rounded-3xl bg-white shadow-card"
              >
                <img
                  src={item.image_url}
                  alt=""
                  className="h-72 w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <div className="absolute bottom-3 right-3 rounded-full bg-ink/90 px-3 py-1 text-xs font-semibold text-white">
                  {item.currency} {item.price.toLocaleString("en-IN")}
                </div>
              </a>
            ))}
          </div>
        )}

        {items.length > 0 && cursor ? (
          <div className="mt-8 flex justify-center">
            <button
              onClick={() => runSearch(cursor)}
              className="rounded-full border border-ink/20 px-6 py-3 text-sm font-semibold text-ink transition hover:border-ink"
            >
              Load more
            </button>
          </div>
        ) : null}
      </section>
    </main>
  );
}
