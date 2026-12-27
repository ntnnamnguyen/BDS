"use client";

import type { ReactNode } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export type ChartDatum = Record<string, string | number | null | undefined>;

interface ChartTooltipProps {
  active?: boolean;
  payload?: { value?: string | number; name?: ReactNode }[];
  label?: ReactNode;
  unit: string;
  yLabel?: string;
}

const AXIS_TICK_STYLE = { fill: "var(--tlc-muted)", fontSize: 11 };
const CHART_MARGIN = { top: 8, right: 12, left: 0, bottom: 0 };

const formatNumericTick = (value: string | number) =>
  typeof value === "number" ? value.toLocaleString("vi-VN") : String(value);

function ChartTooltip({
  active,
  payload,
  label,
  unit,
  yLabel,
}: ChartTooltipProps) {
  if (!active || !payload?.length) return null;
  const firstEntry = payload[0];
  if (!firstEntry) return null;
  const tooltipLabel = label ?? firstEntry.name;

  return (
    <div className="rounded-[4px] border border-tlc-border bg-tlc-elevated p-3 text-sm text-tlc-ink shadow-sm">
      {tooltipLabel ? (
        <p className="text-xs text-tlc-muted">{tooltipLabel}</p>
      ) : null}
      <p className="font-semibold tabular-nums">
        {typeof firstEntry.value === "number"
          ? firstEntry.value.toLocaleString("vi-VN")
          : firstEntry.value}{" "}
        {unit}
      </p>
      {yLabel ? <p className="text-xs text-tlc-muted">{yLabel}</p> : null}
    </div>
  );
}

interface RechartsRendererProps {
  type: "area" | "bar" | "pie";
  data: ChartDatum[];
  xKey: string;
  yKey: string;
  yLabel?: string;
  unit: string;
  colors: string[];
  yAxisWidth: number;
}

export function RechartsRenderer({
  type,
  data,
  xKey,
  yKey,
  yLabel,
  unit,
  colors,
  yAxisWidth,
}: RechartsRendererProps) {
  const mainColor = colors[0];

  const renderChart = () => {
    switch (type) {
      case "area":
        return (
          <AreaChart data={data} margin={CHART_MARGIN}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--tlc-border)" />
            <XAxis
              dataKey={xKey}
              stroke="var(--tlc-muted)"
              tick={AXIS_TICK_STYLE}
              interval="preserveStartEnd"
            />
            <YAxis
              width={yAxisWidth}
              stroke="var(--tlc-muted)"
              tick={AXIS_TICK_STYLE}
              tickFormatter={formatNumericTick}
              domain={[(min: number) => min - 10, (max: number) => max + 10]}
            />
            <Tooltip content={<ChartTooltip unit={unit} yLabel={yLabel} />} />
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
          <BarChart data={data} margin={CHART_MARGIN}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--tlc-border)" />
            <XAxis
              dataKey={xKey}
              stroke="var(--tlc-muted)"
              tick={AXIS_TICK_STYLE}
              interval="preserveStartEnd"
            />
            <YAxis
              width={yAxisWidth}
              stroke="var(--tlc-muted)"
              tick={AXIS_TICK_STYLE}
              tickFormatter={formatNumericTick}
            />
            <Tooltip content={<ChartTooltip unit={unit} yLabel={yLabel} />} />
            <Bar dataKey={yKey} fill={mainColor} />
          </BarChart>
        );

      case "pie":
        return (
          <PieChart>
            <Pie
              data={data}
              dataKey={yKey}
              nameKey={xKey}
              cx="50%"
              cy="50%"
              outerRadius="68%"
              stroke="var(--tlc-elevated)"
            >
              {data.map((_, i) => (
                <Cell key={i} fill={colors[i % colors.length]} />
              ))}
            </Pie>
            <Tooltip content={<ChartTooltip unit={unit} yLabel={yLabel} />} />
            <Legend
              formatter={(value) => (
                <span className="text-xs text-tlc-body">{value}</span>
              )}
            />
          </PieChart>
        );

      default:
        return null;
    }
  };

  return (
    <ResponsiveContainer width="100%" height="100%" minWidth={10}>
      {renderChart()}
    </ResponsiveContainer>
  );
}
