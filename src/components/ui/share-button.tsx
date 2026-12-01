"use client";

import { Share2 } from "lucide-react";
import { useToast } from "./toast";

type ShareButtonProps = {
  advertisementId?: string;
  className?: string;
  title: string;
  url: string;
};

export function ShareButton({ advertisementId, className = "", title, url }: ShareButtonProps) {
  const showToast = useToast();

  async function shareAdvertisement() {
    const shareUrl = new URL(url, window.location.origin).toString();

    try {
      if (navigator.share) {
        await navigator.share({ title, url: shareUrl });
      } else {
        await navigator.clipboard.writeText(shareUrl);
        showToast({ message: "Advertisement link copied.", tone: "success" });
      }
      if (advertisementId) {
        fetch("/api/interactions/click", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ advertisementId, eventType: "share" }),
          keepalive: true,
        }).catch(() => undefined);
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      showToast({
        message: "This browser couldn't share the link. Copy the page address to share it.",
        tone: "error",
      });
    }
  }

  return (
    <button
      aria-label={`Share ${title}`}
      className={`grid size-8 place-items-center rounded-lg text-muted transition-colors hover:bg-[#f5f5f0] hover:text-accent ${className}`}
      onClick={shareAdvertisement}
      type="button"
    >
      <Share2 aria-hidden="true" size={16} />
    </button>
  );
}
