
import { Construction } from "lucide-react";

export default function PlaceholderPage({ title }) {
  return (
    <div className="flex min-h-[55vh] flex-col items-center justify-center text-center">
      <div className="rounded-2xl bg-[var(--tf-primary)]/10 p-5 text-[var(--tf-primary)]">
        <Construction size={34} />
      </div>

      <h1 className="mt-5 text-2xl font-bold">{title}</h1>

      <p className="mt-2 max-w-md text-sm text-[var(--tf-muted)]">
        This module is being developed. It will be connected to the TeamFlow
        backend during the integration stage.
      </p>
    </div>
  );
}
