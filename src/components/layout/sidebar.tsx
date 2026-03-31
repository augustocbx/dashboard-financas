"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  ArrowLeftRight,
  Wallet,
  TrendingUp,
  Lightbulb,
  Globe,
  Settings,
  RefreshCw,
  Check,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";

const nav = [
  { href: "/", label: "Painel", icon: LayoutDashboard },
  { href: "/transactions", label: "Transações", icon: ArrowLeftRight },
  { href: "/accounts", label: "Contas", icon: Wallet },
  { href: "/investments", label: "Investimentos", icon: TrendingUp },
  { href: "/insights", label: "Insights", icon: Lightbulb },
  { href: "/services", label: "Serviços", icon: Globe },
  { href: "/settings", label: "Configurações", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed left-0 top-0 z-30 hidden h-full w-60 flex-col border-r border-border bg-card md:flex">
      <div className="flex h-16 items-center gap-2 border-b border-border px-6">
        <Wallet className="h-6 w-6 text-primary" />
        <span className="text-lg font-bold">Financas</span>
      </div>

      <nav className="flex-1 space-y-1 p-3">
        {nav.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <SyncButton />
    </aside>
  );
}

type SyncState = "idle" | "syncing" | "success" | "error";

interface SyncResult {
  accounts: number;
  transactions: number;
  balance: boolean;
  errors: string[];
}

function SyncButton() {
  const [state, setState] = useState<SyncState>("idle");
  const [result, setResult] = useState<SyncResult | null>(null);

  async function handleSync() {
    setState("syncing");
    setResult(null);
    try {
      const res = await fetch("/api/sync", { method: "POST" });
      const json = await res.json();
      if (json.success) {
        setResult(json.data);
        setState(json.data.errors.length > 0 ? "error" : "success");
      } else {
        setState("error");
      }
      setTimeout(() => {
        window.location.reload();
      }, 2000);
    } catch {
      setState("error");
      setTimeout(() => setState("idle"), 3000);
    }
  }

  return (
    <div className="border-t border-border p-3 space-y-2">
      {/* Sync result feedback */}
      {state === "success" && result && (
        <div className="rounded-lg bg-success/10 border border-success/20 p-2.5 text-xs space-y-1 animate-in fade-in duration-300">
          <div className="flex items-center gap-1.5 font-medium text-success">
            <Check className="h-3.5 w-3.5" />
            Sincronizado
          </div>
          <div className="text-muted-foreground">
            {result.accounts} contas, {result.transactions} transações
          </div>
        </div>
      )}

      {state === "error" && result && (
        <div className="rounded-lg bg-destructive/10 border border-destructive/20 p-2.5 text-xs space-y-1 animate-in fade-in duration-300">
          <div className="flex items-center gap-1.5 font-medium text-destructive">
            <X className="h-3.5 w-3.5" />
            Erro na sincronização
          </div>
          <div className="text-muted-foreground">
            {result.accounts} contas, {result.transactions} transações
          </div>
        </div>
      )}

      <button
        onClick={handleSync}
        disabled={state === "syncing"}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-3 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-70"
      >
        <RefreshCw
          className={cn("h-4 w-4", state === "syncing" && "animate-spin")}
        />
        {state === "syncing" ? "Sincronizando..." : "Sincronizar com Pierre"}
      </button>
    </div>
  );
}
