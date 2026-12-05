
import { LoaderCircle } from "lucide-react";

export default function LoadingState({
  message = "Loading...",
  fullPage = false,
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 ${
        fullPage ? "min-h-[65vh]" : "min-h-48"
      }`}
      role="status"
      aria-live="polite"
    >
      <LoaderCircle
        size={30}
        className="animate-spin text-[var(--tf-primary)]"
      />

      <p className="text-sm text-[var(--tf-muted)]">
        {message}
      </p>
    </div>
  );
}
