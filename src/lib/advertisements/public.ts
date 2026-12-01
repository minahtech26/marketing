import "server-only";

import { createClient } from "@supabase/supabase-js";
import { cache } from "react";

const PAGE_SIZE = 12;
type RawAdvertisement = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  advertisement_type: string;
  is_featured: boolean;
  is_sponsored?: boolean;
  destination_url: string | null;
  created_at: string;
  published_at: string | null;
  business_name: string | null;
  business_logo: string | null;
  website_url: string | null;
  whatsapp_number: string | null;
  category_id: string | null;
  category_name: string | null;
  category_slug: string | null;
  media_url: string | null;
  thumbnail_url: string | null;
  platform: string | null;
  like_count: number;
  view_count: number;
  click_count: number;
};

export type PublicAdvertisement = {
  id: string;
  slug: string;
  title: string;
  description: string;
  type: "image" | "youtube" | "instagram" | "facebook";
  isFeatured: boolean;
  isSponsored: boolean;
  destinationUrl: string | null;
  createdAt: string;
  publishedAt: string | null;
  business: {
    name: string;
    logoUrl: string | null;
    websiteUrl: string | null;
    whatsappNumber: string | null;
  };
  category: { id: string; name: string; slug: string } | null;
  media: { url: string; thumbnailUrl: string | null; platform: string | null } | null;
  likes: number;
  views: number;
  clicks: number;
  engagementScore: number;
};

export type PublicCategory = {
  id: string;
  name: string;
  slug: string;
  icon: string | null;
};

export type PublicSort = "latest" | "trending" | "most_viewed" | "most_liked";
export type PublicMediaFilter = "image" | "video";

export type DataResult<T> =
  | { data: T; error: null; total: number }
  | { data: null; error: string; total: 0 };

type AdvertisementFilters = {
  category?: string;
  featured?: boolean;
  media?: PublicMediaFilter;
  page?: number;
  pageSize?: number;
  query?: string;
  sort?: PublicSort;
};

function createPublicClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) return null;

  return createClient(url, key, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
  });
}

function configurationError<T>(): DataResult<T> {
  return {
    data: null,
    error: "Public listings are unavailable until the Supabase project is configured.",
    total: 0,
  };
}

function queryError<T>(scope: string, message: string): DataResult<T> {
  console.error(`[public data] ${scope}: ${message}`);
  return {
    data: null,
    error: "We couldn't load this content. Please try again later.",
    total: 0,
  };
}

function safeHttpsUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

function toAdvertisement(row: RawAdvertisement): PublicAdvertisement | null {
  if (!["image", "youtube", "instagram", "facebook"].includes(row.advertisement_type)) {
    return null;
  }

  const likes = Math.max(0, Number(row.like_count) || 0);
  const views = Math.max(0, Number(row.view_count) || 0);
  const clicks = Math.max(0, Number(row.click_count) || 0);

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description ?? "",
    type: row.advertisement_type as PublicAdvertisement["type"],
    isFeatured: row.is_featured,
    isSponsored: row.is_sponsored ?? false,
    destinationUrl: safeHttpsUrl(row.destination_url),
    createdAt: row.created_at,
    publishedAt: row.published_at,
    business: {
      name: row.business_name ?? "Independent advertiser",
      logoUrl: safeHttpsUrl(row.business_logo),
      websiteUrl: safeHttpsUrl(row.website_url),
      whatsappNumber: row.whatsapp_number ?? null,
    },
    category: row.category_id && row.category_name && row.category_slug
      ? { id: row.category_id, name: row.category_name, slug: row.category_slug }
      : null,
    media: row.media_url
      ? {
          url: safeHttpsUrl(row.media_url) ?? "",
          thumbnailUrl: safeHttpsUrl(row.thumbnail_url),
          platform: row.platform,
        }
      : null,
    likes,
    views,
    clicks,
    engagementScore: likes * 4 + clicks * 3 + views * 0.1,
  };
}

function sanitizeSearch(value: string): string {
  return value
    .normalize("NFKC")
    .replace(/[(),.%_*\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 100);
}

export async function getPublicAdvertisements(
  filters: AdvertisementFilters = {},
): Promise<DataResult<PublicAdvertisement[]>> {
  const client = createPublicClient();
  if (!client) return configurationError();

  const pageSize = Math.min(Math.max(filters.pageSize ?? PAGE_SIZE, 1), 48);
  const page = Math.max(filters.page ?? 1, 1);
  const sort = filters.sort ?? "latest";
  const search = filters.query ? sanitizeSearch(filters.query) : "";
  const offset = (page - 1) * pageSize;

  const [{ data, error }, countResult] = await Promise.all([
    client.rpc("search_public_advertisements", {
      p_category_slug: filters.category || null,
      p_media_type: filters.media || null,
      p_query: search || null,
      p_sort: sort,
      p_featured: filters.featured ?? null,
      p_offset: offset,
      p_limit: pageSize,
    }),
    client.rpc("count_public_advertisements", {
      p_category_slug: filters.category || null,
      p_media_type: filters.media || null,
      p_query: search || null,
      p_featured: filters.featured ?? null,
    }),
  ]);
  if (error) return queryError("advertisements", error.message);
  if (countResult.error) return queryError("advertisement count", countResult.error.message);

  const advertisements = ((data ?? []) as unknown as RawAdvertisement[])
    .map(toAdvertisement)
    .filter((ad): ad is PublicAdvertisement => ad !== null);
  const count = Number(countResult.data) || 0;

  return {
    data: advertisements,
    error: null,
    total: count,
  };
}

export async function getPublicCategories(): Promise<DataResult<PublicCategory[]>> {
  const client = createPublicClient();
  if (!client) return configurationError();

  const { data, error, count } = await client
    .from("categories")
    .select("id,name,slug,icon", { count: "exact" })
    .eq("is_active", true)
    .order("name", { ascending: true })
    .returns<PublicCategory[]>();

  if (error) return queryError("categories", error.message);
  return { data: data ?? [], error: null, total: count ?? data?.length ?? 0 };
}

export const getPublicAdvertisementBySlug = cache(async (
  slug: string,
): Promise<DataResult<PublicAdvertisement | null>> => {
  const client = createPublicClient();
  if (!client) return configurationError();

  const { data, error } = await client
    .from("public_advertisements")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (error) return queryError("advertisement details", error.message);
  return {
    data: data ? toAdvertisement(data as unknown as RawAdvertisement) : null,
    error: null,
    total: data ? 1 : 0,
  };
});
