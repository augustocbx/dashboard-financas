"use client";

import { useEffect, useState } from "react";
import { Card, CardHeader, CardTitle, CardValue } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import { PiggyBank } from "lucide-react";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from "recharts";

interface Investment {
  category: string;
  applied: number;
  redeemed: number;
  balance: number;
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
];

export default function InvestmentsPage() {
  const [investments, setInvestments] = useState<Investment[]>([]);
  const [totalInvested, setTotalInvested] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/investments")
      .then((r) => r.json())
      .then((json) => {
        if (json.success) {
          setInvestments(json.data.investments);
          setTotalInvested(json.data.totalInvested);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex h-[50vh] items-center justify-center text-muted-foreground">
        Carregando...
      </div>
    );
  }

  const chartData = investments
    .filter((inv) => inv.balance > 0)
    .map((inv) => ({
      name: inv.category,
      value: inv.balance,
    }));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Investimentos</h1>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between mb-2">
          <CardTitle>Total Investido</CardTitle>
          <PiggyBank className="h-5 w-5 text-accent" />
        </CardHeader>
        <CardValue className="text-accent">
          {formatCurrency(totalInvested)}
        </CardValue>
      </Card>

      {investments.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {chartData.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base font-semibold text-foreground">
                  Distribuição
                </CardTitle>
              </CardHeader>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={chartData}
                    dataKey="value"
                    nameKey="name"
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
                    }}
                    formatter={(value) => formatCurrency(Number(value))}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-base font-semibold text-foreground">
                Posições
              </CardTitle>
            </CardHeader>
            <div className="space-y-3">
              {investments.map((inv) => (
                <div
                  key={inv.category}
                  className="flex items-center justify-between rounded-lg border border-border p-3"
                >
                  <div>
                    <p className="font-medium">{inv.category}</p>
                    <p className="text-xs text-muted-foreground">
                      Aplicado: {formatCurrency(inv.applied)} | Resgatado: {formatCurrency(inv.redeemed)}
                    </p>
                  </div>
                  <span className={`font-bold ${inv.balance > 0 ? "text-success" : "text-destructive"}`}>
                    {formatCurrency(inv.balance)}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      ) : (
        <Card>
          <div className="flex h-40 items-center justify-center text-muted-foreground">
            Nenhum investimento encontrado. Sincronize com Pierre para começar.
          </div>
        </Card>
      )}
    </div>
  );
}
