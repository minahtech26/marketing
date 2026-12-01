import { ArrowUpRight, Eye, Heart, Play } from "lucide-react";
import Link from "next/link";
import { ShareButton } from "./share-button";
import { AnonymousLikeButton } from "@/components/marketing/anonymous-interactions";

type VideoAdvertisementCardProps = {
  advertisementId?: string;
  businessName: string;
  category: string;
  embedUrl?: string;
  href: string;
  posterUrl?: string;
  title: string;
  videoUrl: string | null;
  likeCount?: number;
  viewCount?: number;
  sponsored?: boolean;
};

export function VideoAdvertisementCard({
  advertisementId,
  businessName,
  category,
  embedUrl,
  href,
  posterUrl,
  title,
  videoUrl,
  likeCount = 0,
  viewCount = 0,
  sponsored = false,
}: VideoAdvertisementCardProps) {
  return (
    <article className="group overflow-hidden rounded-[22px] border border-[#e9e3f2] bg-white transition duration-300 hover:-translate-y-1.5 hover:border-[#cfc0fb] hover:shadow-[0_20px_50px_-24px_rgba(53,33,111,0.28)]">
      <div className="relative aspect-video overflow-hidden bg-[#202522]">
        {embedUrl ? (
          <iframe
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            className="absolute inset-0 size-full"
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
            src={embedUrl}
            title={`${title} video`}
          />
        ) : posterUrl && videoUrl ? (
          <Link
            aria-label={`Watch ${title} on its original platform`}
            className="absolute inset-0 bg-cover bg-center"
            href={videoUrl}
            rel="noopener noreferrer"
            style={{ backgroundImage: `url("${posterUrl.replaceAll('"', "%22")}")` }}
            target="_blank"
          >
            <span className="absolute inset-0 grid place-items-center bg-black/20 text-white transition-colors hover:bg-black/35">
              <Play aria-hidden="true" fill="currentColor" size={38} />
            </span>
          </Link>
        ) : videoUrl ? (
          <Link
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-white"
            href={videoUrl}
            rel="noopener noreferrer"
            target="_blank"
          >
            <span className="grid size-12 place-items-center rounded-full bg-white/15">
              <Play aria-hidden="true" fill="currentColor" size={20} />
            </span>
            <span className="text-xs text-white/75">Watch on the original platform</span>
          </Link>
        ) : (
          <Link
            aria-label={`View ${title} details`}
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-white"
            href={href}
          >
            <span className="grid size-12 place-items-center rounded-full bg-white/15">
              <Play aria-hidden="true" fill="currentColor" size={20} />
            </span>
            <span className="text-xs text-white/75">View video advertisement</span>
          </Link>
        )}
        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-[#35216f] shadow-sm backdrop-blur">
          {category}
        </span>
        {sponsored ? (
          <span className="absolute right-3 top-3 rounded-full bg-[#35216f] px-2.5 py-1 text-[11px] font-bold text-white">
            Sponsored
          </span>
        ) : null}
      </div>
      <div className="flex items-center justify-between gap-3 p-4">
        <div className="min-w-0">
          <p className="truncate text-[10px] font-bold uppercase tracking-[0.08em] text-[#8b7daf]">{businessName}</p>
          <Link className="mt-1 block truncate font-heading text-sm font-bold tracking-[-0.02em] hover:text-accent" href={href}>
            {title}
          </Link>
        </div>
        <div className="flex items-center gap-1">
          {advertisementId ? (
            <AnonymousLikeButton advertisementId={advertisementId} initialCount={likeCount} title={title} />
          ) : (
            <span className="inline-flex items-center gap-1 text-xs text-muted"><Heart size={14} />{likeCount}</span>
          )}
          <span className="inline-flex items-center gap-1 text-xs text-muted"><Eye size={14} />{viewCount}</span>
        </div>
        <Link
          aria-label={`View ${title} details`}
          className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#edf2ed] text-accent transition-colors hover:bg-[#e2ebe4]"
          href={href}
        >
          <ArrowUpRight size={17} />
        </Link>
        <ShareButton advertisementId={advertisementId} title={title} url={href} />
      </div>
    </article>
  );
}
