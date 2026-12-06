
import {
  Table,
  TableContainer,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "../Table";

import Pagination from "../Pagination";
import SkeletonTable from "../Skeleton/SkeletonTable";
import EmptyState from "../EmptyState";
import Card from "../Card";

import { AlertCircle, RefreshCw } from "lucide-react";

export default function DataTable({
  columns = [],
  data = [],
  loading = false,
  error = "",
  toolbar,
  currentPage = 1,
  totalPages = 1,
  pageSize = 10,
  totalItems,
  onPageChange,
  onRetry,
  getRowId = (row, index) => row.id ?? row._id ?? index,
  emptyTitle = "No records found",
  emptyDescription = "There are no records to display.",
  skeletonRows = 5,
  className = "",
  minWidth = "700px",
}) {
  const totalRecords = totalItems ?? data.length;

  const startRecord =
    totalRecords === 0
      ? 0
      : (currentPage - 1) * pageSize + 1;

  const endRecord = Math.min(
    currentPage * pageSize,
    totalRecords,
  );

  const getColumnKey = (column, index) =>
    column.key ??
    column.id ??
    `${column.header || "column"}-${index}`;

  return (
    <Card className={`space-y-5 ${className}`}>
      {toolbar && (
        <div className="tf-anim-up flex flex-col gap-3">
          {toolbar}
        </div>
      )}

      {error && !loading && (
        <div className="tf-anim-up flex items-start gap-3 rounded-xl border border-[var(--tf-danger)]/30 bg-[var(--tf-danger)]/5 p-4">
          <AlertCircle
            size={20}
            className="mt-0.5 shrink-0 text-[var(--tf-danger)]"
          />

          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[var(--tf-danger)]">
              Unable to load records
            </p>

            <p className="mt-1 text-xs leading-5 text-[var(--tf-muted)]">
              {error}
            </p>
          </div>

          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-[var(--tf-border)] px-3 py-2 text-xs font-semibold transition hover:bg-[var(--tf-surface-secondary)] active:scale-95"
            >
              <RefreshCw size={14} />
              Retry
            </button>
          )}
        </div>
      )}

      {loading ? (
        <SkeletonTable
          rows={skeletonRows}
          columns={columns.length || 5}
        />
      ) : error ? null : data.length === 0 ? (
        <EmptyState
          title={emptyTitle}
          description={emptyDescription}
        />
      ) : (
        <div className="tf-anim-fade">
          <TableContainer>
            <Table
              className="min-w-full"
              style={{ minWidth }}
            >
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  {columns.map((column, columnIndex) => (
                    <TableHead
                      key={getColumnKey(column, columnIndex)}
                      className={column.headerClassName}
                    >
                      {column.header}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>

              <TableBody>
                {data.map((row, rowIndex) => (
                  <TableRow
                    key={getRowId(row, rowIndex)}
                    className="tf-anim-up"
                    style={{
                      animationDelay: `${Math.min(rowIndex * 35, 350)}ms`,
                    }}
                  >
                    {columns.map((column, columnIndex) => {
                      const value = column.accessor
                        ? column.accessor(row)
                        : row[column.key];

                      return (
                        <TableCell
                          key={getColumnKey(column, columnIndex)}
                          className={column.className}
                        >
                          {column.render
                            ? column.render(value, row, rowIndex)
                            : value ?? "—"}
                        </TableCell>
                      );
                    })}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </div>
      )}

      {!loading && !error && data.length > 0 && (
        <div className="flex flex-col items-center justify-between gap-4 border-t border-[var(--tf-border)] pt-4 sm:flex-row">
          <p className="text-xs text-[var(--tf-muted)]">
            Showing{" "}
            <span className="font-bold text-[var(--tf-text)]">
              {startRecord.toLocaleString("en-IN")}
            </span>{" "}
            to{" "}
            <span className="font-bold text-[var(--tf-text)]">
              {endRecord.toLocaleString("en-IN")}
            </span>{" "}
            of{" "}
            <span className="font-bold text-[var(--tf-text)]">
              {totalRecords.toLocaleString("en-IN")}
            </span>{" "}
            records
          </p>

          {onPageChange && totalPages > 1 && (
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={onPageChange}
            />
          )}
        </div>
      )}
    </Card>
  );
}
