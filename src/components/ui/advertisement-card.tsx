import { ArrowUpRight, Eye, Heart } from "lucide-react";
import Link from "next/link";
import { ShareButton } from "./share-button";
import { AnonymousLikeButton } from "@/components/marketing/anonymous-interactions";

export type AdvertisementCardProps = {
  businessName: string;
  category: string;
  description?: string;
  href: string;
  imageUrl: string;
  isLiked?: boolean;
  likeCount: number;
  onLikeToggle?: () => void;
  advertisementId?: string;
  sponsored?: boolean;
  title: string;
  viewCount: number;
};

export function AdvertisementCard({
  businessName,
  category,
  description,
  href,
  imageUrl,
  isLiked = false,
  likeCount,
  onLikeToggle,
  advertisementId,
  sponsored,
  title,
  viewCount,
}: AdvertisementCardProps) {
  return (
    <article className="group overflow-hidden rounded-[22px] border border-[#e9e3f2] bg-white transition duration-300 hover:-translate-y-1.5 hover:border-[#cfc0fb] hover:shadow-[0_20px_50px_-24px_rgba(53,33,111,0.28)]">
      <Link aria-label={`View advertisement: ${title}`} className="block" href={href}>
        <div
          aria-label={`${title} advertisement artwork`}
          className="relative aspect-[4/3] overflow-hidden bg-gradient-to-br from-[#f0ebff] via-[#fff0e8] to-[#e6fff6] bg-cover bg-center transition-transform duration-500 group-hover:bg-[length:105%_105%]"
          role="img"
          style={imageUrl ? { backgroundImage: `url("${imageUrl.replaceAll('"', "%22")}")` } : undefined}
        >
          {!imageUrl ? (
            <span aria-hidden="true" className="absolute inset-0 grid place-items-center font-heading text-5xl font-extrabold tracking-[-0.08em] text-[#7047eb]/20">
              Marketly
            </span>
          ) : null}
          <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-[#35216f] shadow-sm backdrop-blur">
            {category}
          </span>
          {sponsored ? (
            <span className="absolute right-3 top-3 rounded-full bg-[#35216f] px-2.5 py-1 text-[11px] font-bold text-white">
              Sponsored
            </span>
          ) : null}
        </div>
      </Link>
      <div className="p-4 pt-3.5">
        <p className="text-[11px] font-bold uppercase tracking-[0.09em] text-[#8b7daf]">{businessName}</p>
        <Link className="mt-1.5 block font-heading text-base font-bold leading-snug tracking-[-0.025em] transition-colors hover:text-accent" href={href}>
          {title}
        </Link>
        {description ? (
          <p className="mt-2 line-clamp-2 min-h-10 text-xs leading-5 text-muted">
            {description}
          </p>
        ) : null}
        <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
          <div className="flex items-center gap-3 text-xs text-muted">
            <span className="inline-flex items-center gap-1">
              <Eye aria-hidden="true" size={15} />
              {viewCount.toLocaleString()}
            </span>
            <span className="inline-flex items-center gap-1">
              <Heart aria-hidden="true" size={15} />
              {likeCount.toLocaleString()}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <ShareButton advertisementId={advertisementId} title={title} url={href} />
            {advertisementId ? (
              <AnonymousLikeButton
                advertisementId={advertisementId}
                initialCount={likeCount}
                title={title}
              />
            ) : onLikeToggle ? (
              <button
                aria-label={isLiked ? `Unlike ${title}` : `Like ${title}`}
                aria-pressed={isLiked}
                className={`grid size-8 place-items-center rounded-lg transition-colors hover:bg-[#f5f5f0] ${isLiked ? "text-[#b74438]" : "text-muted hover:text-[#b74438]"}`}
                onClick={onLikeToggle}
                type="button"
              >
                <Heart fill={isLiked ? "currentColor" : "none"} size={16} />
              </button>
            ) : null}
            <Link
              aria-label={`Open ${title}`}
              className="grid size-8 place-items-center rounded-lg text-accent transition-colors hover:bg-[#edf2ed]"
              href={href}
            >
              <ArrowUpRight size={17} />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
