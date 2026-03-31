"use client";

import { useEffect, useState } from "react";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { X, Plus, ShieldOff } from "lucide-react";

export default function SettingsPage() {
  const [excluded, setExcluded] = useState<string[]>([]);
  const [allCategories, setAllCategories] = useState<string[]>([]);
  const [selected, setSelected] = useState("");
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    const res = await fetch("/api/excluded-categories");
    const json = await res.json();
    if (json.success) {
      setExcluded(json.data.excluded);
      setAllCategories(json.data.all);
    }
    setLoading(false);
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await fetch("/api/excluded-categories");
      const json = await res.json();
      if (!cancelled && json.success) {
        setExcluded(json.data.excluded);
        setAllCategories(json.data.all);
      }
      if (!cancelled) setLoading(false);
    })();
    return () => { cancelled = true; };
  }, []);

  async function handleAdd() {
    if (!selected) return;
    await fetch("/api/excluded-categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ category: selected }),
    });
    setSelected("");
    fetchData();
  }

  async function handleRemove(category: string) {
    await fetch("/api/excluded-categories", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ category }),
    });
    fetchData();
  }

  const available = allCategories.filter((c) => !excluded.includes(c));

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
        <ShieldOff className="h-6 w-6 text-muted-foreground" />
        <h1 className="text-2xl font-bold">Configurações</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base font-semibold text-foreground">
            Categorias ignoradas
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Essas categorias são excluídas dos gráficos de gastos, receitas e insights.
            Útil para investimentos, transferências entre contas, etc.
          </p>
        </CardHeader>

        {/* Add new */}
        <div className="flex gap-2 mb-4">
          <Select
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
            placeholder="Selecionar categoria..."
            options={available.map((c) => ({ value: c, label: c }))}
            className="flex-1"
          />
          <Button onClick={handleAdd} disabled={!selected} size="md">
            <Plus className="h-4 w-4 mr-1" />
            Adicionar
          </Button>
        </div>

        {/* Current list */}
        <div className="space-y-2">
          {excluded.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">
              Nenhuma categoria ignorada.
            </p>
          ) : (
            excluded.map((cat) => (
              <div
                key={cat}
                className="flex items-center justify-between rounded-lg border border-border px-4 py-2.5"
              >
                <span className="text-sm">{cat}</span>
                <button
                  onClick={() => handleRemove(cat)}
                  className="text-muted-foreground hover:text-destructive transition-colors"
                  title="Remover"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}
