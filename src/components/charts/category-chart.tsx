"use client";

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";

interface CategoryData {
  category: string;
  total: number;
  count: number;
}

const COLORS = [
  "#2563eb",
  "#7c3aed",
  "#db2777",
  "#ea580c",
  "#16a34a",
  "#0891b2",
  "#ca8a04",
  "#dc2626",
  "#4f46e5",
  "#059669",
];

const fmt = (v: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);

export function CategoryChart({ data }: { data: CategoryData[] }) {
  const top = data.slice(0, 6);
  const rest = data.slice(6);
  const chartData =
    rest.length > 0
      ? [
          ...top,
          {
            category: "Outros",
            total: rest.reduce((s, c) => s + c.total, 0),
            count: rest.reduce((s, c) => s + c.count, 0),
          },
        ]
      : top;

  const grandTotal = chartData.reduce((s, c) => s + c.total, 0);

  return (
    <div className="flex flex-col md:flex-row items-center gap-4">
      <div className="w-full md:w-1/2 min-h-[220px]">
        <ResponsiveContainer width="100%" height={220}>
          <PieChart>
            <Pie
              data={chartData}
              dataKey="total"
              nameKey="category"
              cx="50%"
              cy="50%"
              innerRadius={55}
              outerRadius={95}
              paddingAngle={2}
              label={false}
            >
              {chartData.map((_, i) => (
                <Cell key={i} fill={COLORS[i % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                background: "var(--card)",
                border: "1px solid var(--border)",
                borderRadius: 8,
                fontSize: 13,
              }}
              formatter={(value) => fmt(Number(value))}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <div className="w-full md:w-1/2 space-y-2">
        {chartData.map((item, i) => {
          const pct = grandTotal > 0 ? (item.total / grandTotal) * 100 : 0;
          return (
            <div key={item.category} className="flex items-center gap-2 text-sm">
              <span
                className="inline-block h-3 w-3 shrink-0 rounded-sm"
                style={{ backgroundColor: COLORS[i % COLORS.length] }}
              />
              <span className="flex-1 truncate" title={item.category}>{item.category}</span>
              <span className="text-muted-foreground whitespace-nowrap">
                {pct.toFixed(0)}%
              </span>
              <span className="font-medium whitespace-nowrap w-24 text-right">
                {fmt(item.total)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
