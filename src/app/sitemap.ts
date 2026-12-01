import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";

type SitemapAdvertisement = {
  slug: string;
  updated_at: string | null;
  published_at: string | null;
};

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
    "https://marketly.example";
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: origin,
      changeFrequency: "daily",
      priority: 1,
      lastModified: new Date(),
    },
    {
      url: `${origin}/explore`,
      changeFrequency: "hourly",
      priority: 0.9,
    },
  ];

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return staticRoutes;

  try {
    const supabase = createClient(url, key, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data, error } = await supabase
      .from("advertisements")
      .select("slug,updated_at,published_at")
      .eq("status", "approved")
      .not("published_at", "is", null)
      .order("published_at", { ascending: false })
      .limit(5000)
      .returns<SitemapAdvertisement[]>();
    if (error || !data) return staticRoutes;

    const advertisementRoutes = data.map((advertisement) => ({
      url: `${origin}/advertisements/${encodeURIComponent(advertisement.slug)}`,
      changeFrequency: "weekly" as const,
      priority: 0.7,
      lastModified: new Date(
        advertisement.updated_at ?? advertisement.published_at ?? new Date(),
      ),
    }));

    return [...staticRoutes, ...advertisementRoutes];
  } catch {
    return staticRoutes;
  }
}
