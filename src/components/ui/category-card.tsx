import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";

type CategoryCardProps = {
  count?: number;
  href: string;
  icon: ReactNode;
  name: string;
  tone?: "violet" | "coral" | "orange" | "mint" | "indigo" | "lavender";
};

const tones = {
  violet: "bg-[#7047eb] text-white",
  coral: "bg-[#ff6859] text-white",
  orange: "bg-[#ffaa45] text-[#35216f]",
  mint: "bg-[#36cfa1] text-[#173c35]",
  indigo: "bg-[#35216f] text-white",
  lavender: "bg-[#f0ebff] text-[#7047eb]",
};

export function CategoryCard({ count, href, icon, name, tone = "lavender" }: CategoryCardProps) {
  return (
    <Link
      className="group flex min-h-32 flex-col justify-between rounded-[20px] border border-transparent bg-white p-4 shadow-[0_8px_24px_-20px_rgba(53,33,111,0.4)] transition duration-300 hover:-translate-y-1 hover:border-[#e3dafa] hover:shadow-[0_18px_36px_-20px_rgba(53,33,111,0.38)]"
      href={href}
    >
      <div className="flex items-start justify-between">
        <span className={`grid size-11 place-items-center rounded-[15px] transition-transform duration-300 group-hover:rotate-[-7deg] group-hover:scale-110 ${tones[tone]}`}>
          {icon}
        </span>
        <ArrowUpRight
          aria-hidden="true"
          className="text-[#aaa2b8] transition-transform group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-accent"
          size={17}
        />
      </div>
      <div className="mt-4 flex items-end justify-between gap-2">
        <span className="font-heading text-sm font-bold leading-snug tracking-[-0.02em]">{name}</span>
        {count !== undefined ? (
          <span className="text-xs text-muted">{count.toLocaleString()}</span>
        ) : null}
      </div>
    </Link>
  );
}
