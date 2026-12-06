
import {
  Table,
  TableContainer,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "../Table";

import Skeleton from "./Skeleton";

export default function SkeletonTable({
  rows = 5,
  columns = 5,
  showHeader = true,
}) {
  const columnArray = Array.from(
    { length: columns },
    (_, index) => index,
  );

  const rowArray = Array.from(
    { length: rows },
    (_, index) => index,
  );

  return (
    <TableContainer className="tf-anim-fade">
      <Table aria-label="Loading table">
        {showHeader && (
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              {columnArray.map((column) => (
                <TableHead key={column}>
                  <Skeleton className="h-3 w-20" />
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
        )}

        <TableBody>
          {rowArray.map((row) => (
            <TableRow
              key={row}
              className="hover:bg-transparent"
            >
              {columnArray.map((column) => (
                <TableCell key={column}>
                  <Skeleton
                    className={`h-4 ${
                      column === 0
                        ? "w-32"
                        : column === columns - 1
                          ? "w-16"
                          : "w-24"
                    }`}
                  />
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
