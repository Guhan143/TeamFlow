import { cn } from "../../../lib/utils";

export function TableContainer({ children, className }) {
  return (
    <div
      className={cn(
        "w-full overflow-x-auto rounded-xl border border-[var(--tf-border)]",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function Table({ children, className }) {
  return (
    <table className={cn("w-full border-collapse text-sm", className)}>
      {children}
    </table>
  );
}

export function TableHeader({ children, className }) {
  return (
    <thead className={cn("bg-[var(--tf-surface-secondary)]", className)}>
      {children}
    </thead>
  );
}

export function TableBody({ children, className }) {
  return <tbody className={className}>{children}</tbody>;
}

export function TableFooter({ children, className }) {
  return (
    <tfoot
      className={cn(
        "border-t border-[var(--tf-border)] bg-[var(--tf-surface-secondary)] font-medium",
        className,
      )}
    >
      {children}
    </tfoot>
  );
}

export function TableRow({ children, className }) {
  return (
    <tr
      className={cn(
        "border-b border-[var(--tf-border)] last:border-b-0 transition-colors hover:bg-[var(--tf-surface-secondary)]/60",
        className,
      )}
    >
      {children}
    </tr>
  );
}

export function TableHead({ children, className }) {
  return (
    <th
      scope="col"
      className={cn(
        "whitespace-nowrap px-5 py-4 text-left text-xs font-semibold uppercase tracking-wide text-[var(--tf-muted)]",
        className,
      )}
    >
      {children}
    </th>
  );
}

export function TableCell({ children, className }) {
  return (
    <td
      className={cn(
        "whitespace-nowrap px-5 py-4 text-sm text-[var(--tf-text)]",
        className,
      )}
    >
      {children}
    </td>
  );
}

export function TableCaption({ children, className }) {
  return (
    <caption
      className={cn(
        "caption-bottom py-4 text-sm text-[var(--tf-muted)]",
        className,
      )}
    >
      {children}
    </caption>
  );
}
