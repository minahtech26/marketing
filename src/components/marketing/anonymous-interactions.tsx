"use client";

import { Heart } from "lucide-react";
import { useEffect, useRef, useState } from "react";

type LikeButtonProps = {
  advertisementId: string;
  initialCount: number;
  title: string;
};

export function AnonymousLikeButton({
  advertisementId,
  initialCount,
  title,
}: LikeButtonProps) {
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(initialCount);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/interactions/state", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ advertisementId }),
      cache: "no-store",
    })
      .then((response) => response.ok ? response.json() : null)
      .then((state: { liked: boolean; likeCount: number } | null) => {
        if (!cancelled && state) {
          setLiked(state.liked);
          setLikeCount(state.likeCount);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [advertisementId]);

  async function toggleLike() {
    if (pending) return;
    setPending(true);
    const previousLiked = liked;
    const previousCount = likeCount;
    const optimisticLiked = !previousLiked;
    setLiked(optimisticLiked);
    setLikeCount(Math.max(0, previousCount + (optimisticLiked ? 1 : -1)));

    try {
      const response = await fetch("/api/interactions/like", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ advertisementId }),
      });
      if (!response.ok) throw new Error("Like request failed");
      const state = await response.json() as { liked: boolean; likeCount: number };
      setLiked(state.liked);
      setLikeCount(state.likeCount);
    } catch {
      setLiked(previousLiked);
      setLikeCount(previousCount);
    } finally {
      setPending(false);
    }
  }

  return (
    <button
      aria-label={liked ? `Unlike ${title}` : `Like ${title}`}
      aria-pressed={liked}
      className={`inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold transition-colors disabled:cursor-wait disabled:opacity-60 ${liked ? "bg-[#fff0ed] text-[#b74438]" : "text-muted hover:bg-[#f5f5f0] hover:text-[#b74438]"}`}
      disabled={pending}
      onClick={toggleLike}
      type="button"
    >
      <Heart aria-hidden="true" fill={liked ? "currentColor" : "none"} size={15} />
      <span>{likeCount.toLocaleString()}</span>
    </button>
  );
}

export function AdvertisementViewTracker({
  advertisementId,
  children,
}: {
  advertisementId: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        fetch("/api/interactions/view", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ advertisementId }),
          keepalive: true,
        }).catch(() => undefined);
      },
      { threshold: 0.5 },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [advertisementId]);

  return <div ref={ref}>{children}</div>;
}
