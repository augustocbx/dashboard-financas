"use client";

import { useEffect, useState } from "react";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertTriangle, CheckCircle, Info, ArrowUp, Lightbulb } from "lucide-react";

interface Insight {
  type: "warning" | "info" | "success" | "trend";
  title: string;
  description: string;
  value?: string;
}

export default function InsightsPage() {
  const [insights, setInsights] = useState<Insight[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard")
      .then((r) => r.json())
      .then((json) => {
        if (json.success) setInsights(json.data.insights);
      })
      .finally(() => setLoading(false));
  }, []);

  const icons = {
    warning: <AlertTriangle className="h-6 w-6 text-warning" />,
    info: <Info className="h-6 w-6 text-primary" />,
    success: <CheckCircle className="h-6 w-6 text-success" />,
    trend: <ArrowUp className="h-6 w-6 text-accent" />,
  };

  const bg = {
    warning: "border-warning/30 bg-warning/5",
    info: "border-primary/30 bg-primary/5",
    success: "border-success/30 bg-success/5",
    trend: "border-accent/30 bg-accent/5",
  };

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
        <Lightbulb className="h-6 w-6 text-warning" />
        <h1 className="text-2xl font-bold">Insights Financeiros</h1>
      </div>

      {insights.length > 0 ? (
        <div className="space-y-4">
          {insights.map((insight, i) => (
            <Card key={i} className={`border-2 ${bg[insight.type]}`}>
              <div className="flex items-start gap-4">
                {icons[insight.type]}
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold">{insight.title}</h3>
                    {insight.value && (
                      <span className="text-xl font-bold">{insight.value}</span>
                    )}
                  </div>
                  <p className="mt-1 text-muted-foreground">
                    {insight.description}
                  </p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <div className="flex h-40 items-center justify-center text-muted-foreground">
            Nenhum insight ainda. Sincronize mais dados para gerar insights.
          </div>
        </Card>
      )}
    </div>
  );
}
