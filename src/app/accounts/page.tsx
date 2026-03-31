"use client";

import { useEffect, useState } from "react";
import { Card, CardHeader, CardTitle, CardValue } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import { Building2, CreditCard, Landmark, PiggyBank } from "lucide-react";

interface Account {
  account_id: string;
  provider_code: string;
  account_name: string;
  account_type: string;
  account_subtype: string;
  balance: number;
  currency_code: string;
  marketing_name: string;
  updated_at: string;
}

const typeIcons: Record<string, React.ReactNode> = {
  BANK: <Landmark className="h-5 w-5 text-primary" />,
  CREDIT: <CreditCard className="h-5 w-5 text-warning" />,
  INVESTMENT: <PiggyBank className="h-5 w-5 text-accent" />,
  LOAN: <Building2 className="h-5 w-5 text-destructive" />,
};

const typeLabels: Record<string, string> = {
  BANK: "Contas Bancárias",
  CREDIT: "Cartões de Crédito",
  INVESTMENT: "Investimentos",
  LOAN: "Empréstimos",
};

export default function AccountsPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/accounts")
      .then((r) => r.json())
      .then((json) => {
        if (json.success) setAccounts(json.data.accounts);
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

  const grouped = accounts.reduce(
    (acc, a) => {
      const type = a.account_type;
      if (!acc[type]) acc[type] = [];
      acc[type].push(a);
      return acc;
    },
    {} as Record<string, Account[]>
  );

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">Contas</h1>

      {Object.entries(grouped).map(([type, accts]) => (
        <div key={type} className="space-y-4">
          <div className="flex items-center gap-2">
            {typeIcons[type]}
            <h2 className="text-lg font-semibold">
              {typeLabels[type] || type}
            </h2>
            <span className="text-sm text-muted-foreground">
              ({accts.length})
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {accts.map((account) => (
              <Card key={account.account_id}>
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-medium">{account.account_name}</p>
                    <p className="text-sm text-muted-foreground">
                      {account.provider_code} - {account.account_subtype.replace(/_/g, " ")}
                    </p>
                    {account.marketing_name && (
                      <p className="text-xs text-muted-foreground mt-1">
                        {account.marketing_name}
                      </p>
                    )}
                  </div>
                  {typeIcons[type]}
                </div>
                <CardValue className="mt-4">
                  {formatCurrency(account.balance, account.currency_code)}
                </CardValue>
              </Card>
            ))}
          </div>
        </div>
      ))}

      {accounts.length === 0 && (
        <Card>
          <div className="flex h-40 items-center justify-center text-muted-foreground">
            Nenhuma conta encontrada. Sincronize com Pierre para começar.
          </div>
        </Card>
      )}
    </div>
  );
}
