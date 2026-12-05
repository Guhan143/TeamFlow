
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
    totalRecords
  );

  // Generate a stable key for every column.
  const getColumnKey = (column, index) =>
    column.key ??
    column.id ??
    `${column.header || "column"}-${index}`;

  return (
    <Card className={`space-y-5 ${className}`}>
      {/* Toolbar */}
      {toolbar && (
        <div className="flex flex-col gap-3">
          {toolbar}
        </div>
      )}

      {/* Error State */}
      {error && !loading && (
        <div className="flex items-start gap-3 rounded-xl border border-[var(--tf-danger)]/30 bg-[var(--tf-danger)]/5 p-4">
          <AlertCircle
            size={20}
            className="mt-0.5 shrink-0 text-[var(--tf-danger)]"
          />

          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-[var(--tf-danger)]">
              Unable to load records
            </p>

            <p className="mt-1 text-xs text-[var(--tf-muted)]">
              {error}
            </p>
          </div>

          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-[var(--tf-border)] px-3 py-2 text-xs font-medium hover:bg-[var(--tf-surface-secondary)]"
            >
              <RefreshCw size={14} />
              Retry
            </button>
          )}
        </div>
      )}

      {/* Loading State */}
      {loading ? (
        <SkeletonTable
          rows={skeletonRows}
          columns={columns.length || 5}
        />
      ) : error ? null : data.length === 0 ? (
        /* Empty State */
        <EmptyState
          title={emptyTitle}
          description={emptyDescription}
        />
      ) : (
        /* Table */
        <TableContainer>
          <Table
            className="min-w-full"
            style={{ minWidth }}
          >
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                {columns.map((column, columnIndex) => {
                  const columnKey = getColumnKey(
                    column,
                    columnIndex
                  );

                  return (
                    <TableHead
                      key={columnKey}
                      className={column.headerClassName}
                    >
                      {column.header}
                    </TableHead>
                  );
                })}
              </TableRow>
            </TableHeader>

            <TableBody>
              {data.map((row, rowIndex) => (
                <TableRow
                  key={getRowId(row, rowIndex)}
                >
                  {columns.map((column, columnIndex) => {
                    const columnKey = getColumnKey(
                      column,
                      columnIndex
                    );

                    const value = column.accessor
                      ? column.accessor(row)
                      : row[column.key];

                    return (
                      <TableCell
                        key={columnKey}
                        className={column.className}
                      >
                        {column.render
                          ? column.render(
                              value,
                              row,
                              rowIndex
                            )
                          : value ?? "—"}
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* Footer */}
      {!loading && !error && data.length > 0 && (
        <div className="flex flex-col items-center justify-between gap-4 border-t border-[var(--tf-border)] pt-4 sm:flex-row">
          <p className="text-xs text-[var(--tf-muted)]">
            Showing{" "}
            <span className="font-semibold text-[var(--tf-text)]">
              {startRecord.toLocaleString("en-IN")}
            </span>
            {" "}to{" "}
            <span className="font-semibold text-[var(--tf-text)]">
              {endRecord.toLocaleString("en-IN")}
            </span>
            {" "}of{" "}
            <span className="font-semibold text-[var(--tf-text)]">
              {totalRecords.toLocaleString("en-IN")}
            </span>
            {" "}records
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
