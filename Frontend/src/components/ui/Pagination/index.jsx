
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";

import { cn } from "../../../lib/utils";

function getPageNumbers(currentPage, totalPages) {
  if (totalPages <= 5) {
    return Array.from(
      { length: totalPages },
      (_, index) => index + 1,
    );
  }

  if (currentPage <= 3) {
    return [1, 2, 3, 4, "...", totalPages];
  }

  if (currentPage >= totalPages - 2) {
    return [
      1,
      "...",
      totalPages - 3,
      totalPages - 2,
      totalPages - 1,
      totalPages,
    ];
  }

  return [
    1,
    "...",
    currentPage - 1,
    currentPage,
    currentPage + 1,
    "...",
    totalPages,
  ];
}

function PageButton({
  children,
  onClick,
  disabled = false,
  active = false,
  ariaLabel,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex h-9 min-w-9 items-center justify-center rounded-lg border px-2.5",
        "text-sm font-semibold transition-all duration-200",
        "hover:-translate-y-0.5 active:translate-y-0 active:scale-95",
        active
          ? "border-[var(--tf-primary)] bg-[var(--tf-primary)] text-white shadow-sm"
          : "border-[var(--tf-border)] bg-[var(--tf-surface)] text-[var(--tf-text)] hover:border-[var(--tf-primary)]/40 hover:bg-[var(--tf-primary)]/5",
        disabled && "pointer-events-none opacity-40",
      )}
    >
      {children}
    </button>
  );
}

export default function Pagination({
  currentPage = 1,
  totalPages = 1,
  onPageChange,
}) {
  const safeTotalPages = Math.max(
    1,
    Number(totalPages) || 1,
  );

  const safeCurrentPage = Math.min(
    Math.max(1, Number(currentPage) || 1),
    safeTotalPages,
  );

  if (safeTotalPages <= 1) return null;

  const pages = getPageNumbers(
    safeCurrentPage,
    safeTotalPages,
  );

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-col items-center justify-between gap-4 sm:flex-row"
    >
      <p className="text-xs text-[var(--tf-muted)]">
        Page{" "}
        <span className="font-bold text-[var(--tf-text)]">
          {safeCurrentPage}
        </span>{" "}
        of{" "}
        <span className="font-bold text-[var(--tf-text)]">
          {safeTotalPages}
        </span>
      </p>

      <div className="flex items-center gap-1.5">
        <PageButton
          ariaLabel="First page"
          disabled={safeCurrentPage === 1}
          onClick={() => onPageChange(1)}
        >
          <ChevronsLeft size={16} />
        </PageButton>

        <PageButton
          ariaLabel="Previous page"
          disabled={safeCurrentPage === 1}
          onClick={() => onPageChange(safeCurrentPage - 1)}
        >
          <ChevronLeft size={16} />
        </PageButton>

        {pages.map((page, index) => (
          <div key={`${page}-${index}`}>
            {page === "..." ? (
              <span className="flex h-9 min-w-8 items-center justify-center text-[var(--tf-muted)]">
                ...
              </span>
            ) : (
              <PageButton
                active={page === safeCurrentPage}
                ariaLabel={`Page ${page}`}
                onClick={() => onPageChange(page)}
              >
                {page}
              </PageButton>
            )}
          </div>
        ))}

        <PageButton
          ariaLabel="Next page"
          disabled={safeCurrentPage === safeTotalPages}
          onClick={() => onPageChange(safeCurrentPage + 1)}
        >
          <ChevronRight size={16} />
        </PageButton>

        <PageButton
          ariaLabel="Last page"
          disabled={safeCurrentPage === safeTotalPages}
          onClick={() => onPageChange(safeTotalPages)}
        >
          <ChevronsRight size={16} />
        </PageButton>
      </div>
    </nav>
  );
}
