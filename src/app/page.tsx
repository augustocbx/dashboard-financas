"use client";

import { useEffect, useState } from "react";
import { Card, CardHeader, CardTitle, CardValue } from "@/components/ui/card";
import { MonthlyChart } from "@/components/charts/monthly-chart";
import { CategoryChart } from "@/components/charts/category-chart";
import { BalanceChart } from "@/components/charts/balance-chart";
import { TransactionModal } from "@/components/transaction-modal";
import { formatCurrency } from "@/lib/utils";
import {
  Wallet,
  TrendingDown,
  TrendingUp,
  PiggyBank,
  AlertTriangle,
  CheckCircle,
  Info,
  ArrowUp,
} from "lucide-react";

interface DashboardData {
  totalBalance: number;
  totalInvested: number;
  totalExpenses: number;
  totalIncome: number;
  expensesByCategory: Array<{ category: string; total: number; count: number }>;
  monthlyTotals: Array<{ month: string; income: number; expenses: number }>;
  balanceHistory: Array<{ date: string; total_balance: number }>;
  insights: Array<{
    type: "warning" | "info" | "success" | "trend";
    title: string;
    description: string;
    value?: string;
  }>;
  lastSync?: { completed_at: string };
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedMonth, setSelectedMonth] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/dashboard")
      .then((r) => r.json())
      .then((json) => {
        if (json.success) setData(json.data);
        else setError(json.error);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="text-muted-foreground">Carregando painel...</div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center gap-4">
        <p className="text-destructive">{error || "Falha ao carregar dados"}</p>
        <p className="text-sm text-muted-foreground">
          Clique em &quot;Sincronizar com Pierre&quot; na barra lateral para buscar seus dados.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Painel</h1>
        {data.lastSync && (
          <span className="text-xs text-muted-foreground">
            Última sync: {new Date(data.lastSync.completed_at).toLocaleString("pt-BR")}
          </span>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between mb-2">
            <CardTitle>Saldo Total</CardTitle>
            <Wallet className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardValue className="text-primary">
            {formatCurrency(data.totalBalance)}
          </CardValue>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between mb-2">
            <CardTitle>Gastos (mês)</CardTitle>
            <TrendingDown className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardValue className="text-destructive">
            {formatCurrency(data.totalExpenses)}
          </CardValue>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between mb-2">
            <CardTitle>Receita (mês)</CardTitle>
            <TrendingUp className="h-4 w-4 text-success" />
          </CardHeader>
          <CardValue className="text-success">
            {formatCurrency(data.totalIncome)}
          </CardValue>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between mb-2">
            <CardTitle>Total Investido</CardTitle>
            <PiggyBank className="h-4 w-4 text-accent" />
          </CardHeader>
          <CardValue className="text-accent">
            {formatCurrency(data.totalInvested)}
          </CardValue>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-semibold text-foreground">
              Receitas vs Gastos Mensais
            </CardTitle>
          </CardHeader>
          {data.monthlyTotals.length > 0 ? (
            <MonthlyChart data={data.monthlyTotals} onBarClick={setSelectedMonth} />
          ) : (
            <EmptyState />
          )}
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base font-semibold text-foreground">
              Gastos por Categoria
            </CardTitle>
          </CardHeader>
          {data.expensesByCategory.length > 0 ? (
            <CategoryChart data={data.expensesByCategory} />
          ) : (
            <EmptyState />
          )}
        </Card>
      </div>

      {/* Balance History */}
      {data.balanceHistory.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-semibold text-foreground">
              Evolução do Saldo
            </CardTitle>
          </CardHeader>
          <BalanceChart data={data.balanceHistory} />
        </Card>
      )}

      {/* Insights */}
      {data.insights.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-semibold text-foreground">
              Insights
            </CardTitle>
          </CardHeader>
          <div className="space-y-3">
            {data.insights.map((insight, i) => (
              <InsightCard key={i} insight={insight} />
            ))}
          </div>
        </Card>
      )}
      <TransactionModal
        month={selectedMonth}
        onClose={() => setSelectedMonth(null)}
      />
    </div>
  );
}

function InsightCard({
  insight,
}: {
  insight: {
    type: "warning" | "info" | "success" | "trend";
    title: string;
    description: string;
    value?: string;
  };
}) {
  const icons = {
    warning: <AlertTriangle className="h-5 w-5 text-warning" />,
    info: <Info className="h-5 w-5 text-primary" />,
    success: <CheckCircle className="h-5 w-5 text-success" />,
    trend: <ArrowUp className="h-5 w-5 text-accent" />,
  };

  const bg = {
    warning: "bg-warning/10 border-warning/20",
    info: "bg-primary/10 border-primary/20",
    success: "bg-success/10 border-success/20",
    trend: "bg-accent/10 border-accent/20",
  };

  return (
    <div className={`flex items-start gap-3 rounded-lg border p-4 ${bg[insight.type]}`}>
      {icons[insight.type]}
      <div className="flex-1">
        <div className="flex items-center justify-between">
          <h4 className="font-medium">{insight.title}</h4>
          {insight.value && (
            <span className="text-sm font-bold">{insight.value}</span>
          )}
        </div>
        <p className="text-sm text-muted-foreground">{insight.description}</p>
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex h-[200px] items-center justify-center text-sm text-muted-foreground">
      Sem dados. Sincronize com Pierre para começar.
    </div>
  );
}
