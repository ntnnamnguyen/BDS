"use client";

import React from "react";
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
  columns?: ColumnConfig[] | string; // Đổi thành optional để an toàn
  data?: DataRow[] | string;        // Đổi thành optional để an toàn
  className?: string;
}

export const DataTable = ({
  title,
  description,
  columns = [], // Gán mặc định mảng rỗng
  data = [],    // Gán mặc định mảng rỗng
  className,
}: DataTableProps) => {
 
  const safeColumns = parseData<ColumnConfig>(columns);
  const safeData = parseData<DataRow>(data);

  const renderValue = (value: unknown): React.ReactNode => {
    if (value === null || value === undefined) return null;
    if (React.isValidElement(value)) return value;
    if (typeof value === "string" || typeof value === "number") return value;
    if (typeof value === "boolean") return value ? "true" : "false";
    return JSON.stringify(value);
  };

  // Nếu hoàn toàn không có dữ liệu, không render bảng để tránh tốn không gian
  if (safeData.length === 0) return null;

  return (
    <div className={cn("my-16 w-full", className)}>
      {/* Header của Bảng */}
      {(title || description) && (
        <div className="mb-8 text-center">
          {title && (
            <h4 className="font-heading text-lg font-semibold text-tlc-ink mb-2">
              {title}
            </h4>
          )}
          {description && (
            <div className="flex justify-center items-center gap-4">
              <div className="h-px w-10 bg-tlc-bronze-border" />
              <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-muted">
                {description}
              </span>
              <div className="h-px w-10 bg-tlc-bronze-border" />
            </div>
          )}
        </div>
      )}

      {/* Cấu trúc Bảng Luxury */}
      <div className="overflow-x-auto rounded-[10px] border border-tlc-border bg-tlc-elevated">
        <Table>
          <TableHeader className="bg-tlc-surface">
            <TableRow className="border-b border-tlc-border hover:bg-transparent">
              {safeColumns.map((col) => (
                <TableHead
                  key={col.key}
                  className={cn(
                    "h-11 px-5 text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-muted",
                    col.align === "center" && "text-center",
                    col.align === "right" && "text-right"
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
                className="group border-b border-tlc-border last:border-0 hover:bg-tlc-surface/60 transition-colors"
              >
                {safeColumns.map((col) => (
                  <TableCell
                    key={col.key}
                    className={cn(
                      "px-5 py-3.5 text-sm text-tlc-body",
                      col.align === "center" && "text-center",
                      col.align === "right" && "text-right tabular-nums font-medium text-tlc-ink"
                    )}
                  >
                    {/* Kiểm tra an toàn trước khi truy cập item[col.key] */}
                    {col.format
                      ? col.format(item[col.key])
                      : renderValue(item[col.key])}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};
