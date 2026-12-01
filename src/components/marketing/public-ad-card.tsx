import { AdvertisementCard } from "@/components/ui/advertisement-card";
import { VideoAdvertisementCard } from "@/components/ui/video-advertisement-card";
import type { PublicAdvertisement } from "@/lib/advertisements/public";

export function getSocialEmbedUrl(type: PublicAdvertisement["type"], rawUrl: string | null): string | undefined {
  if (!rawUrl) return undefined;

  try {
    const url = new URL(rawUrl);
    const host = url.hostname.toLowerCase();

    if (type === "youtube" && ["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be"].includes(host)) {
      const pathParts = url.pathname.split("/").filter(Boolean);
      const id =
        url.searchParams.get("v") ??
        (host === "youtu.be" ? pathParts[0] : pathParts[pathParts.length - 1]);
      return id && /^[\w-]{11}$/.test(id)
        ? `https://www.youtube-nocookie.com/embed/${id}`
        : undefined;
    }

    if (type === "instagram" && ["instagram.com", "www.instagram.com"].includes(host)) {
      const match = url.pathname.match(/^\/(reel|p|tv)\/([A-Za-z0-9_-]+)/);
      return match ? `https://www.instagram.com/${match[1]}/${match[2]}/embed` : undefined;
    }

    if (
      type === "facebook" &&
      ["facebook.com", "www.facebook.com", "m.facebook.com", "fb.watch"].includes(host)
    ) {
      return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url.toString())}&show_text=false`;
    }
  } catch {
    return undefined;
  }

  return undefined;
}

export function PublicAdvertisementCard({ advertisement }: { advertisement: PublicAdvertisement }) {
  const href = `/advertisements/${encodeURIComponent(advertisement.slug)}`;
  const mediaUrl = advertisement.media?.url || null;

  if (advertisement.type === "image") {
    return (
      <AdvertisementCard
        advertisementId={advertisement.id}
        businessName={advertisement.business.name}
        category={advertisement.category?.name ?? "Other"}
        description={advertisement.description}
        href={href}
        imageUrl={advertisement.media?.thumbnailUrl ?? mediaUrl ?? ""}
        isLiked={false}
        likeCount={advertisement.likes}
        sponsored={advertisement.isSponsored}
        title={advertisement.title}
        viewCount={advertisement.views}
      />
    );
  }

  return (
    <VideoAdvertisementCard
      advertisementId={advertisement.id}
      businessName={advertisement.business.name}
      category={advertisement.category?.name ?? "Other"}
      embedUrl={getSocialEmbedUrl(advertisement.type, mediaUrl)}
      href={href}
      posterUrl={advertisement.media?.thumbnailUrl ?? undefined}
      sponsored={advertisement.isSponsored}
      title={advertisement.title}
      videoUrl={mediaUrl}
      likeCount={advertisement.likes}
      viewCount={advertisement.views}
    />
  );
}
