"use client";

import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { formatCurrency, formatDate } from "@/lib/utils";
import { ArrowDownCircle, ArrowUpCircle, ChevronLeft, ChevronRight } from "lucide-react";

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

const PAGE_SIZE = 30;

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [total, setTotal] = useState(0);
  const [categories, setCategories] = useState<string[]>([]);
  const [accountNames, setAccountNames] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [filters, setFilters] = useState({
    startDate: "",
    endDate: "",
    category: "",
    accountName: "",
    type: "",
  });

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      const params = new URLSearchParams();
      if (filters.startDate) params.set("startDate", filters.startDate);
      if (filters.endDate) params.set("endDate", filters.endDate);
      if (filters.category) params.set("category", filters.category);
      if (filters.accountName) params.set("accountName", filters.accountName);
      if (filters.type) params.set("type", filters.type);
      params.set("limit", String(PAGE_SIZE));
      params.set("offset", String(page * PAGE_SIZE));

      const res = await fetch(`/api/transactions?${params}`);
      const json = await res.json();
      if (!cancelled && json.success) {
        setTransactions(json.data.transactions);
        setTotal(json.data.total);
        setCategories(json.data.categories);
        setAccountNames(json.data.accountNames);
      }
      if (!cancelled) setLoading(false);
    }
    load();
    return () => { cancelled = true; };
  }, [filters, page]);

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Transações</h1>

      {/* Filters */}
      <Card>
        <div className="flex flex-wrap gap-3">
          <Input
            type="date"
            value={filters.startDate}
            onChange={(e) =>
              setFilters((f) => ({ ...f, startDate: e.target.value }))
            }
            className="w-40"
          />
          <Input
            type="date"
            value={filters.endDate}
            onChange={(e) =>
              setFilters((f) => ({ ...f, endDate: e.target.value }))
            }
            className="w-40"
          />
          <Select
            value={filters.category}
            onChange={(e) => {
              setFilters((f) => ({ ...f, category: e.target.value }));
              setPage(0);
            }}
            placeholder="Todas categorias"
            options={categories.map((c) => ({ value: c, label: c }))}
            className="w-48"
          />
          <Select
            value={filters.accountName}
            onChange={(e) => {
              setFilters((f) => ({ ...f, accountName: e.target.value }));
              setPage(0);
            }}
            placeholder="Todas contas"
            options={accountNames.map((a) => ({ value: a, label: a }))}
            className="w-48"
          />
          <Select
            value={filters.type}
            onChange={(e) => {
              setFilters((f) => ({ ...f, type: e.target.value }));
              setPage(0);
            }}
            placeholder="Todos tipos"
            options={[
              { value: "DEBIT", label: "Débito" },
              { value: "CREDIT", label: "Crédito" },
            ]}
            className="w-32"
          />
          <Button
            variant="secondary"
            onClick={() => {
              setFilters({
                startDate: "",
                endDate: "",
                category: "",
                accountName: "",
                type: "",
              });
              setPage(0);
            }}
          >
            Limpar
          </Button>
        </div>
      </Card>

      {/* Transaction list */}
      <Card className="p-0 overflow-hidden">
        {loading ? (
          <div className="flex h-40 items-center justify-center text-muted-foreground">
            Carregando...
          </div>
        ) : transactions.length === 0 ? (
          <div className="flex h-40 items-center justify-center text-muted-foreground">
            Nenhuma transação encontrada
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                    Data
                  </th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                    Descrição
                  </th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                    Categoria
                  </th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                    Conta
                  </th>
                  <th className="px-4 py-3 text-right font-medium text-muted-foreground">
                    Valor
                  </th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((tx) => (
                  <tr
                    key={tx.id}
                    className="border-b border-border last:border-0 hover:bg-muted/30"
                  >
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                      {formatDate(tx.date)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {tx.type === "DEBIT" ? (
                          <ArrowDownCircle className="h-4 w-4 shrink-0 text-destructive" />
                        ) : (
                          <ArrowUpCircle className="h-4 w-4 shrink-0 text-success" />
                        )}
                        <span className="truncate max-w-[300px]">
                          {tx.description}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium">
                        {tx.category}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {tx.account_name}
                    </td>
                    <td
                      className={`whitespace-nowrap px-4 py-3 text-right font-medium ${
                        tx.type === "DEBIT"
                          ? "text-destructive"
                          : "text-success"
                      }`}
                    >
                      {tx.type === "DEBIT" ? "-" : "+"}
                      {formatCurrency(Math.abs(tx.amount))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-border px-4 py-3">
            <span className="text-sm text-muted-foreground">
              {total} transações
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                disabled={page === 0}
                onClick={() => setPage((p) => p - 1)}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="text-sm">
                {page + 1} / {totalPages}
              </span>
              <Button
                variant="ghost"
                size="sm"
                disabled={page >= totalPages - 1}
                onClick={() => setPage((p) => p + 1)}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
