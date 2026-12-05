
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";

export default function NotificationPagination({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
}) {
  if (totalItems === 0 || totalPages <= 1) {
    return null;
  }

  const start = (currentPage - 1) * pageSize + 1;
  const end = Math.min(currentPage * pageSize, totalItems);

  const visibleCount = Math.min(5, totalPages);

  let startPage = Math.max(
    1,
    currentPage - Math.floor(visibleCount / 2),
  );

  let endPage = startPage + visibleCount - 1;

  if (endPage > totalPages) {
    endPage = totalPages;
    startPage = Math.max(1, endPage - visibleCount + 1);
  }

  const pages = Array.from(
    { length: visibleCount },
    (_, index) => startPage + index,
  );

  const buttonClass =
    "rounded-lg border p-2 transition hover:bg-[var(--tf-surface-secondary)] disabled:cursor-not-allowed disabled:opacity-40";

  const buttonStyle = {
    borderColor: "var(--tf-border)",
    color: "var(--tf-muted)",
  };

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-xs text-[var(--tf-muted)]">
        Showing{" "}
        <span className="font-semibold text-[var(--tf-text)]">
          {start.toLocaleString("en-IN")}
        </span>{" "}
        to{" "}
        <span className="font-semibold text-[var(--tf-text)]">
          {end.toLocaleString("en-IN")}
        </span>{" "}
        of{" "}
        <span className="font-semibold text-[var(--tf-text)]">
          {totalItems.toLocaleString("en-IN")}
        </span>{" "}
        notifications
      </p>

      <div className="flex flex-wrap items-center gap-1">
        <button
          type="button"
          disabled={currentPage === 1}
          onClick={() => onPageChange(1)}
          className={buttonClass}
          style={buttonStyle}
          aria-label="First page"
        >
          <ChevronsLeft size={16} />
        </button>

        <button
          type="button"
          disabled={currentPage === 1}
          onClick={() => onPageChange(currentPage - 1)}
          className={buttonClass}
          style={buttonStyle}
          aria-label="Previous page"
        >
          <ChevronLeft size={16} />
        </button>

        {startPage > 1 && (
          <span className="px-1 text-xs text-[var(--tf-muted)]">
            ...
          </span>
        )}

        {pages.map((page) => {
          const active = currentPage === page;

          return (
            <button
              key={page}
              type="button"
              onClick={() => onPageChange(page)}
              aria-current={active ? "page" : undefined}
              className="min-w-9 rounded-lg border px-3 py-2 text-xs font-medium transition"
              style={{
                backgroundColor: active
                  ? "var(--tf-primary)"
                  : "var(--tf-surface)",
                color: active ? "#FFFFFF" : "var(--tf-muted)",
                borderColor: active
                  ? "var(--tf-primary)"
                  : "var(--tf-border)",
              }}
            >
              {page}
            </button>
          );
        })}

        {endPage < totalPages && (
          <span className="px-1 text-xs text-[var(--tf-muted)]">
            ...
          </span>
        )}

        <button
          type="button"
          disabled={currentPage === totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          className={buttonClass}
          style={buttonStyle}
          aria-label="Next page"
        >
          <ChevronRight size={16} />
        </button>

        <button
          type="button"
          disabled={currentPage === totalPages}
          onClick={() => onPageChange(totalPages)}
          className={buttonClass}
          style={buttonStyle}
          aria-label="Last page"
        >
          <ChevronsRight size={16} />
        </button>
      </div>
    </div>
  );
}
