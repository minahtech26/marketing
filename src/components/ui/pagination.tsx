import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "./button";

type PaginationProps = {
  onPageChange: (page: number) => void;
  page: number;
  totalPages: number;
};

export function Pagination({ onPageChange, page, totalPages }: PaginationProps) {
  if (totalPages <= 1) return null;

  const pages = Array.from({ length: totalPages }, (_, index) => index + 1);
  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-center gap-2">
      <Button
        aria-label="Go to previous page"
        className="size-10 px-0"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        variant="outline"
      >
        <ChevronLeft size={17} />
      </Button>
      {pages.map((pageNumber) => (
        <Button
          aria-current={pageNumber === page ? "page" : undefined}
          aria-label={`Go to page ${pageNumber}`}
          className="size-10 px-0"
          key={pageNumber}
          onClick={() => onPageChange(pageNumber)}
          variant={pageNumber === page ? "primary" : "outline"}
        >
          {pageNumber}
        </Button>
      ))}
      <Button
        aria-label="Go to next page"
        className="size-10 px-0"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        variant="outline"
      >
        <ChevronRight size={17} />
      </Button>
    </nav>
  );
}
