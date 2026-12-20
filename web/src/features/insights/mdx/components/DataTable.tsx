"use client";

import React from "react";

import { DataTableShell } from "@/components/ui/data-table-shell";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn, parseData } from "@/lib/utils";

interface ColumnConfig {
  key: string;
  header: string;
  align?: "left" | "center" | "right";
  format?: (value: unknown) => React.ReactNode;
}

type DataRow = Record<string, unknown>;

interface DataTableProps {
  title?: string;
  description?: string;
  columns?: ColumnConfig[] | string;
  data?: DataRow[] | string;
  className?: string;
}

function renderCellValue(value: unknown): React.ReactNode {
  if (value === null || value === undefined) return null;
  if (React.isValidElement(value)) return value;
  if (typeof value === "string" || typeof value === "number") return value;
  if (typeof value === "boolean") return value ? "true" : "false";
  return JSON.stringify(value);
}

export const DataTable = ({
  title,
  description,
  columns = [],
  data = [],
  className,
}: DataTableProps) => {
  const safeColumns = parseData<ColumnConfig>(columns);
  const safeData = parseData<DataRow>(data);

  if (safeData.length === 0) return null;

  return (
    <div className={cn("my-16 w-full", className)}>
      {(title || description) && (
        <div className="mb-8 text-center">
          {title && (
            <h4 className="mb-2 font-heading text-lg font-medium text-balance text-tlc-ink">
              {title}
            </h4>
          )}
          {description && (
            <div className="flex items-center justify-center gap-4">
              <div className="h-px w-10 bg-tlc-brand-gold/45" />
              <span className="font-sans text-xs font-medium text-tlc-muted">
                {description}
              </span>
              <div className="h-px w-10 bg-tlc-brand-gold/45" />
            </div>
          )}
        </div>
      )}

      <DataTableShell
        framed
        surface="elevated"
        className="rounded-none dark:bg-tlc-surface dark:[--data-table-sticky-bg:var(--tlc-surface)]"
      >
        <Table>
          <TableHeader className="bg-tlc-surface dark:bg-tlc-canvas">
            <TableRow className="border-b border-tlc-border hover:bg-transparent">
              {safeColumns.map((col) => (
                <TableHead
                  key={col.key}
                  className={cn(
                    "h-11 px-5 font-sans text-xs font-semibold text-tlc-muted",
                    col.align === "center" && "text-center",
                    col.align === "right" && "text-right",
                  )}
                >
                  {col.header}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {safeData.map((item, rowIndex) => (
              <TableRow
                key={rowIndex}
                className="group border-b border-tlc-border transition-colors last:border-0 hover:bg-tlc-surface/60"
              >
                {safeColumns.map((col) => (
                  <TableCell
                    key={col.key}
                    className={cn(
                      "px-5 py-3.5 text-sm text-tlc-body",
                      col.align === "center" && "text-center",
                      col.align === "right" &&
                        "text-right font-medium tabular-nums text-tlc-ink",
                    )}
                  >
                    {col.format
                      ? col.format(item[col.key])
                      : renderCellValue(item[col.key])}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataTableShell>
    </div>
  );
};
