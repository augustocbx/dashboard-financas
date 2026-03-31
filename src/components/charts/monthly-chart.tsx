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
  const formatted = data.map((d) => {
    const [year, mon] = d.month.split("-");
    return {
      ...d,
      fullMonth: d.month,
      label: `${mon}/${year.slice(2)}`,
    };
  });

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
        <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" />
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
