"use client";

import { parseData } from "@/lib/utils";
import type { ReactNode } from "react";
import { useSyncExternalStore } from "react";
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from "recharts";

type ChartDatum = Record<string, string | number | null | undefined>;

interface ChartProps {
  type: "area" | "bar" | "pie";
  data: ChartDatum[] | string;
  title: string;
  xKey: string;
  yKey: string;
  xLabel?: string;
  yLabel?: string;
  unit?: string;
  colors?: string[];
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: { value?: string | number }[];
  label?: ReactNode;
}

const COLORS = ["var(--tlc-pine)", "var(--tlc-bronze)", "var(--tlc-safe)", "var(--tlc-warn)", "var(--tlc-muted)"];
const subscribeToClient = () => () => undefined;

export const ChartEngine = ({
  type,
  data,
  title,
  xKey,
  yKey,
  yLabel,
  unit = "",
  colors = COLORS
}: ChartProps) => {
  const isClient = useSyncExternalStore(
    subscribeToClient,
    () => true,
    () => false,
  );

  // ✅ parse data an toàn (fix MDX)
  const safeData = parseData<ChartDatum>(data);
  const mainColor = colors[0];
  // ✅ empty data
  if (!safeData.length) {
    return (
      <div className="w-full h-[380px] flex items-center justify-center text-slate-400">
        No data available
      </div>
    );
  }

  // ✅ Tooltip đẹp + ổn định
  const CustomTooltip = ({ active, payload, label }: CustomTooltipProps) => {
    if (!active || !payload?.length) return null;
    const firstEntry = payload[0];
    if (!firstEntry) return null;

    return (
      <div className="rounded-[8px] border border-tlc-border bg-tlc-elevated p-3 text-sm text-tlc-ink shadow-md">
        <p className="text-xs text-tlc-muted">{label}</p>
        <p className="font-semibold tabular-nums">
          {typeof firstEntry.value === "number"
            ? firstEntry.value.toLocaleString("vi-VN")
            : firstEntry.value}{" "}
          {unit}
        </p>
        <p className="text-xs text-tlc-muted">{yLabel}</p>
      </div>
    );
  };

  const renderChart = () => {
    switch (type) {
      case "area":
        return (
          <AreaChart data={safeData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis
              dataKey={xKey}
              tick={{ fontSize: 11 }}
              interval="preserveStartEnd"
            />
            <YAxis
              width={42}
              tick={{ fontSize: 11 }}
              domain={[
                (min: number) => min - 10,
                (max: number) => max + 10
              ]}
            />
            <Tooltip content={<CustomTooltip />} />
            <Area
              type="monotone"
              dataKey={yKey}
              stroke={mainColor}
              fill={mainColor}
              fillOpacity={0.2}
            />
          </AreaChart>
        );

      case "bar":
        return (
          <BarChart data={safeData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis
              dataKey={xKey}
              tick={{ fontSize: 11 }}
              interval="preserveStartEnd"
            />
            <YAxis width={42} tick={{ fontSize: 11 }} />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey={yKey} fill={mainColor} />
          </BarChart>
        );

      case "pie":
        return (
          <PieChart>
            <Pie
              data={safeData}
              dataKey={yKey}
              nameKey={xKey}
              cx="50%"
              cy="50%"
              outerRadius="68%"
            >
              {safeData.map((_, i) => (
                <Cell key={i} fill={colors[i % colors.length]} />
              ))}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        );

      default:
        return null;
    }
  };

  return (
    <div className="w-full rounded-[10px] border border-tlc-border bg-tlc-elevated p-3.5 sm:p-6">
      
      {/* Header */}
      <div className="mb-4 text-center sm:mb-6">
        <h4 className="font-heading text-lg font-semibold text-tlc-ink">{title}</h4>
        <p className="text-xs text-tlc-muted">
          {unit ? `Đơn vị: ${unit}` : "Dữ liệu thực địa"}
        </p>
      </div>

      {/* Chart container */}
      <div className="h-[260px] w-full sm:h-[360px]">
        {isClient && (
          <ResponsiveContainer width="100%" height="100%" minWidth={10}>
            {renderChart()}
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
};
