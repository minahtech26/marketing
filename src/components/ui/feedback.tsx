import { Inbox } from "lucide-react";
import type { CSSProperties } from "react";
import type { ReactNode } from "react";

type SkeletonProps = {
  className?: string;
  height?: string;
  width?: string;
};

export function Skeleton({ className = "", height = "1rem", width = "100%" }: SkeletonProps) {
  return (
    <span
      aria-hidden="true"
      className={`block animate-pulse rounded-lg bg-[#e9e8e1] ${className}`}
      style={{ height, width }}
    />
  );
}

type EmptyStateProps = {
  action?: ReactNode;
  description: string;
  title: string;
};

export function EmptyState({ action, description, title }: EmptyStateProps) {
  return (
    <section className="flex flex-col items-center px-5 py-14 text-center" role="status">
      <span className="mb-4 grid size-12 place-items-center rounded-2xl bg-[#edf2ed] text-accent">
        <Inbox aria-hidden="true" size={22} />
      </span>
      <h2 className="font-heading text-lg font-semibold">{title}</h2>
      <p className="mt-2 max-w-sm text-sm leading-6 text-muted">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </section>
  );
}

type ProfileAvatarProps = {
  alt: string;
  className?: string;
  name: string;
  size?: number;
  src?: string | null;
};

export function ProfileAvatar({ alt, className = "", name, size = 40, src }: ProfileAvatarProps) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  const style: CSSProperties = {
    height: size,
    width: size,
    ...(src ? { backgroundImage: `url("${src.replaceAll('"', "%22")}")` } : {}),
  };

  return (
    <span
      aria-label={alt}
      className={`inline-grid shrink-0 place-items-center overflow-hidden rounded-full bg-[#edf2ed] bg-cover bg-center font-semibold text-accent ${className}`}
      role="img"
      style={style}
    >
      {!src ? <span className="text-xs">{initials || "?"}</span> : null}
    </span>
  );
}
