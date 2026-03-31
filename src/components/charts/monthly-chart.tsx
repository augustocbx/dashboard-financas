"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

interface MonthlyData {
  month: string;
  income: number;
  expenses: number;
}

interface Props {
  data: MonthlyData[];
  onBarClick?: (month: string) => void;
}

export function MonthlyChart({ data, onBarClick }: Props) {
  const formatted = data.map((d) => ({
    ...d,
    fullMonth: d.month,
    month: d.month.slice(5),
  }));

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const handleClick = (entry: any) => {
    if (onBarClick && entry?.fullMonth) {
      onBarClick(entry.fullMonth);
    }
  };

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={formatted} style={{ cursor: onBarClick ? "pointer" : undefined }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
        <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="var(--muted-foreground)" />
        <YAxis tick={{ fontSize: 12 }} stroke="var(--muted-foreground)" />
        <Tooltip
          contentStyle={{
            background: "var(--card)",
            border: "1px solid var(--border)",
            borderRadius: 8,
          }}
          formatter={(value) =>
            new Intl.NumberFormat("pt-BR", {
              style: "currency",
              currency: "BRL",
            }).format(Number(value))
          }
        />
        <Legend />
        <Bar dataKey="income" name="Receita" fill="var(--success)" radius={[4, 4, 0, 0]} onClick={handleClick} />
        <Bar dataKey="expenses" name="Gastos" fill="var(--destructive)" radius={[4, 4, 0, 0]} onClick={handleClick} />
      </BarChart>
    </ResponsiveContainer>
  );
}
