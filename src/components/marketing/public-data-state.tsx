import { EmptyState } from "@/components/ui/feedback";

export function PublicDataError({ message }: { message: string }) {
  return (
    <div
      className="rounded-2xl border border-[#e8d5ca] bg-[#fff9f4] px-5 py-4 text-sm leading-6 text-[#765b4a]"
      role="status"
    >
      {message}
    </div>
  );
}

export function PublicEmptyState({
  description = "There are no approved advertisements to show here yet.",
  title = "Nothing here just yet",
}: {
  description?: string;
  title?: string;
}) {
  return <EmptyState description={description} title={title} />;
}

export function AdvertisementGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div aria-label="Loading advertisements" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4" role="status">
      {Array.from({ length: count }, (_, index) => (
        <div className="overflow-hidden rounded-2xl border border-border bg-white" key={index}>
          <div className="aspect-[4/3] animate-pulse bg-[#e9e8e1]" />
          <div className="space-y-3 p-4">
            <div className="h-3 w-1/3 animate-pulse rounded bg-[#e9e8e1]" />
            <div className="h-4 w-4/5 animate-pulse rounded bg-[#e9e8e1]" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-[#e9e8e1]" />
          </div>
        </div>
      ))}
    </div>
  );
}
