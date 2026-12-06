
import { LoaderCircle } from "lucide-react";

export default function LoadingState({
  message = "Loading...",
  fullPage = false,
}) {
  return (
    <div
      className={`tf-anim-fade flex flex-col items-center justify-center gap-3 ${
        fullPage ? "min-h-[65vh]" : "min-h-48"
      }`}
      role="status"
      aria-live="polite"
    >
      <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--tf-primary)]/10">
        <LoaderCircle
          size={27}
          className="animate-spin text-[var(--tf-primary)]"
        />
      </div>

      <p className="text-sm font-medium text-[var(--tf-muted)]">
        {message}
      </p>
    </div>
  );
}
