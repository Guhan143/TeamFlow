
import { EmptyState } from "./ReportPrimitives";

export default function ReportTable({
  columns,
  rows,
  rowKey,
  minWidth = "820px",
}) {
  if (!rows?.length) {
    return <EmptyState />;
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-[var(--tf-border)]">
      <table
        className="w-full border-collapse text-left text-sm"
        style={{ minWidth }}
      >
        <thead className="bg-[var(--tf-surface-secondary)]">
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                className={`whitespace-nowrap border-b border-[var(--tf-border)] px-5 py-4 text-[11px] font-bold uppercase tracking-wider text-[var(--tf-muted)] ${
                  column.className || ""
                }`}
              >
                {column.label}
              </th>
            ))}
          </tr>
        </thead>

        <tbody className="divide-y divide-[var(--tf-border)]">
          {rows.map((row, rowIndex) => (
            <tr
              key={row[rowKey] || row.id || rowIndex}
              className="group transition-colors hover:bg-[var(--tf-surface-secondary)]/70"
            >
              {columns.map((column) => (
                <td
                  key={column.key}
                  className={`px-5 py-4 align-middle text-sm text-[var(--tf-text)] ${
                    column.cellClassName || ""
                  }`}
                >
                  {column.render
                    ? column.render(row)
                    : row[column.key] ?? "—"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
