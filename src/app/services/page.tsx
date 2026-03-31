"use client";

import { useEffect, useState } from "react";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  Globe,
  Plus,
  Trash2,
  ShoppingCart,
  ChevronDown,
  ChevronUp,
  Download,
} from "lucide-react";

interface Service {
  id: number;
  name: string;
  domain: string | null;
  keywords: string;
}

interface ServiceSpending {
  name: string;
  domain: string | null;
  total: number;
  count: number;
  recentTransactions: Array<{
    id: string;
    description: string;
    amount: number;
    date: string;
  }>;
}

export default function ServicesPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [spending, setSpending] = useState<ServiceSpending[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [domain, setDomain] = useState("");
  const [keywords, setKeywords] = useState("");

  async function fetchData() {
    const res = await fetch("/api/services");
    const json = await res.json();
    if (json.success) {
      setServices(json.data.services);
      setSpending(json.data.spending);
    }
    setLoading(false);
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await fetch("/api/services");
      const json = await res.json();
      if (!cancelled && json.success) {
        setServices(json.data.services);
        setSpending(json.data.spending);
      }
      if (!cancelled) setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleAdd() {
    if (!name || !keywords) return;
    await fetch("/api/services", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, domain: domain || undefined, keywords }),
    });
    setName("");
    setDomain("");
    setKeywords("");
    fetchData();
  }

  async function handleRemove(id: number) {
    await fetch("/api/services", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    fetchData();
  }

  if (loading) {
    return (
      <div className="flex h-[50vh] items-center justify-center text-muted-foreground">
        Carregando...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Globe className="h-6 w-6 text-primary" />
        <h1 className="text-2xl font-bold">Serviços</h1>
      </div>

      {/* Add new service */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base font-semibold text-foreground">
            Adicionar serviço
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Cadastre serviços para identificar automaticamente seus gastos.
            As palavras-chave serão buscadas nas descrições das transações.
          </p>
        </CardHeader>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nome (ex: Amazon)"
          />
          <Input
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
            placeholder="Domínio (ex: amazon.com.br)"
          />
          <Input
            value={keywords}
            onChange={(e) => setKeywords(e.target.value)}
            placeholder="Palavras-chave (ex: AMAZON,AMZN)"
          />
          <Button
            onClick={handleAdd}
            disabled={!name || !keywords}
          >
            <Plus className="h-4 w-4 mr-1" />
            Adicionar
          </Button>
        </div>
      </Card>

      {/* Spending by service */}
      {spending.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Gastos por serviço</h2>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => window.open("/api/services/export", "_blank")}
            >
              <Download className="h-4 w-4 mr-1" />
              Exportar CSV
            </Button>
          </div>

          {spending.map((s) => {
            const isExpanded = expanded === s.name;
            return (
              <Card key={s.name} className="p-0 overflow-hidden">
                <button
                  onClick={() => setExpanded(isExpanded ? null : s.name)}
                  className="flex w-full items-center gap-4 p-5 text-left hover:bg-muted/30 transition-colors"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                    <ShoppingCart className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold">{s.name}</p>
                      {s.domain && (
                        <span className="text-xs text-muted-foreground">
                          {s.domain}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {s.count} transações
                    </p>
                  </div>
                  <span className="text-lg font-bold text-destructive">
                    {formatCurrency(s.total)}
                  </span>
                  {isExpanded ? (
                    <ChevronUp className="h-4 w-4 text-muted-foreground" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                  )}
                </button>

                {isExpanded && s.recentTransactions.length > 0 && (
                  <div className="border-t border-border">
                    {s.recentTransactions.map((tx) => (
                      <div
                        key={tx.id}
                        className="flex items-center justify-between px-5 py-2.5 text-sm hover:bg-muted/20"
                      >
                        <div className="flex-1 min-w-0">
                          <p className="truncate" title={tx.description}>
                            {tx.description}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {formatDate(tx.date)}
                          </p>
                        </div>
                        <span className="text-destructive font-medium whitespace-nowrap ml-4">
                          {formatCurrency(Math.abs(tx.amount))}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Registered services */}
      {services.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-semibold text-foreground">
              Serviços cadastrados
            </CardTitle>
          </CardHeader>
          <div className="space-y-2">
            {services.map((svc) => (
              <div
                key={svc.id}
                className="flex items-center justify-between rounded-lg border border-border px-4 py-3"
              >
                <div>
                  <p className="font-medium">{svc.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {svc.domain && <span>{svc.domain} | </span>}
                    Palavras-chave: {svc.keywords}
                  </p>
                </div>
                <button
                  onClick={() => handleRemove(svc.id)}
                  className="text-muted-foreground hover:text-destructive transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {services.length === 0 && (
        <Card>
          <div className="flex h-32 items-center justify-center text-muted-foreground">
            Nenhum serviço cadastrado. Adicione um serviço acima para começar.
          </div>
        </Card>
      )}
    </div>
  );
}
