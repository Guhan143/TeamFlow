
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

export function Table({ children, className, ...props }) {
  return (
    <table
      className={cn("w-full border-collapse text-sm", className)}
      {...props}
    >
      {children}
    </table>
  );
}

export function TableHeader({ children, className, ...props }) {
  return (
    <thead
      className={cn("bg-[var(--tf-surface-secondary)]", className)}
      {...props}
    >
      {children}
    </thead>
  );
}

export function TableBody({ children, className, ...props }) {
  return (
    <tbody className={className} {...props}>
      {children}
    </tbody>
  );
}

export function TableFooter({ children, className, ...props }) {
  return (
    <tfoot
      className={cn(
        "border-t border-[var(--tf-border)] bg-[var(--tf-surface-secondary)] font-medium",
        className,
      )}
      {...props}
    >
      {children}
    </tfoot>
  );
}

export function TableRow({ children, className, ...props }) {
  return (
    <tr
      className={cn(
        "border-b border-[var(--tf-border)] last:border-b-0",
        "transition-colors duration-200 hover:bg-[var(--tf-surface-secondary)]/60",
        className,
      )}
      {...props}
    >
      {children}
    </tr>
  );
}

export function TableHead({ children, className, ...props }) {
  return (
    <th
      scope="col"
      className={cn(
        "whitespace-nowrap px-5 py-4 text-left text-[11px]",
        "font-bold uppercase tracking-wider text-[var(--tf-muted)]",
        className,
      )}
      {...props}
    >
      {children}
    </th>
  );
}

export function TableCell({ children, className, ...props }) {
  return (
    <td
      className={cn(
        "whitespace-nowrap px-5 py-4 text-sm text-[var(--tf-text)]",
        className,
      )}
      {...props}
    >
      {children}
    </td>
  );
}

export function TableCaption({ children, className, ...props }) {
  return (
    <caption
      className={cn(
        "caption-bottom py-4 text-sm text-[var(--tf-muted)]",
        className,
      )}
      {...props}
    >
      {children}
    </caption>
  );
}
