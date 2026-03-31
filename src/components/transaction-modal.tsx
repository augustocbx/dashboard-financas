"use client";

import { useEffect, useState } from "react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { X, ArrowDownCircle, ArrowUpCircle } from "lucide-react";

interface Transaction {
  id: string;
  description: string;
  category: string;
  amount: number;
  date: string;
  type: string;
  status: string;
  account_name: string;
}

interface Props {
  month: string | null;
  onClose: () => void;
}

function lastDayOfMonth(yearMonth: string): string {
  const [year, month] = yearMonth.split("-").map(Number);
  const lastDay = new Date(year, month, 0).getDate();
  return `${yearMonth}-${String(lastDay).padStart(2, "0")}`;
}

export function TransactionModal({ month, onClose }: Props) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!month) return;
    let cancelled = false;
    (async () => {
      // Fetch excluded categories to match chart filter
      const exRes = await fetch("/api/excluded-categories");
      const exJson = await exRes.json();
      const excluded = exJson.success ? exJson.data.excluded.join(",") : "";

      const startDate = `${month}-01`;
      const endDate = lastDayOfMonth(month);
      const params = new URLSearchParams({
        startDate,
        endDate,
        limit: "500",
      });
      if (excluded) params.set("excludeCategories", excluded);

      const res = await fetch(`/api/transactions?${params}`);
      const json = await res.json();
      if (!cancelled) {
        if (json.success) setTransactions(json.data.transactions);
        setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [month]);

  if (!month) return null;

  const [year, mon] = month.split("-");
  const title = `${mon}/${year}`;

  const totalExpenses = transactions
    .filter((t) => t.type === "DEBIT")
    .reduce((s, t) => s + Math.abs(t.amount), 0);
  const totalIncome = transactions
    .filter((t) => t.type === "CREDIT")
    .reduce((s, t) => s + t.amount, 0);

  return (
    <>
      <div
        data-testid="modal-backdrop"
        className="fixed inset-0 z-40 bg-black/50"
        onClick={onClose}
      />
      <div className="fixed inset-y-0 right-0 z-50 w-full max-w-2xl overflow-y-auto bg-card border-l border-border shadow-xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-card px-6 py-4">
          <div>
            <h2 className="text-lg font-bold">Transações - {title}</h2>
            <div className="flex gap-4 text-sm mt-1">
              <span className="text-success">Receita: {formatCurrency(totalIncome)}</span>
              <span className="text-destructive">Gastos: {formatCurrency(totalExpenses)}</span>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Fechar"
            className="rounded-lg p-2 hover:bg-muted transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-4">
          {loading ? (
            <div className="flex h-40 items-center justify-center text-muted-foreground">
              Carregando...
            </div>
          ) : transactions.length === 0 ? (
            <div className="flex h-40 items-center justify-center text-muted-foreground">
              Nenhuma transação neste mês.
            </div>
          ) : (
            <div className="space-y-1">
              {transactions.map((tx) => (
                <div
                  key={tx.id}
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-muted/30"
                >
                  {tx.type === "DEBIT" ? (
                    <ArrowDownCircle className="h-4 w-4 shrink-0 text-destructive" />
                  ) : (
                    <ArrowUpCircle className="h-4 w-4 shrink-0 text-success" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm truncate" title={tx.description}>
                      {tx.description}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(tx.date)} - {tx.category} - {tx.account_name}
                    </p>
                  </div>
                  <span
                    className={`text-sm font-medium whitespace-nowrap ${
                      tx.type === "DEBIT" ? "text-destructive" : "text-success"
                    }`}
                  >
                    {tx.type === "DEBIT" ? "-" : "+"}
                    {formatCurrency(Math.abs(tx.amount))}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
