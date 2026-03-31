import { getDb } from "./db/schema";
import { getExcludedCategories } from "./db/queries";

export interface Insight {
  type: "warning" | "info" | "success" | "trend";
  title: string;
  description: string;
  value?: string;
}

function excludedFilter(): { sql: string; params: string[] } {
  const excluded = getExcludedCategories();
  if (excluded.length === 0) return { sql: "1=1", params: [] };
  const placeholders = excluded.map(() => "?").join(", ");
  return { sql: `category NOT IN (${placeholders})`, params: excluded };
}

export function generateInsights(): Insight[] {
  const insights: Insight[] = [];
  const db = getDb();
  const ecf = excludedFilter();

  // Month-over-month comparison
  const momData = db
    .prepare(
      `SELECT
         strftime('%Y-%m', date) as month,
         SUM(CASE WHEN type = 'DEBIT' THEN ABS(amount) ELSE 0 END) as expenses,
         SUM(CASE WHEN type = 'CREDIT' THEN amount ELSE 0 END) as income
       FROM transactions
       WHERE date >= date('now', '-2 months') AND ${ecf.sql}
       GROUP BY month
       ORDER BY month DESC
       LIMIT 2`
    )
    .all(...ecf.params) as Array<{ month: string; expenses: number; income: number }>;

  if (momData.length === 2) {
    const [current, previous] = momData;
    const change = current.expenses - previous.expenses;
    const pct = previous.expenses > 0 ? (change / previous.expenses) * 100 : 0;

    if (pct > 10) {
      insights.push({
        type: "warning",
        title: "Gastos aumentaram",
        description: `Gastos aumentaram ${pct.toFixed(0)}% em relação ao mês anterior (${current.month} vs ${previous.month}).`,
        value: `+${pct.toFixed(0)}%`,
      });
    } else if (pct < -10) {
      insights.push({
        type: "success",
        title: "Gastos diminuíram",
        description: `Gastos diminuíram ${Math.abs(pct).toFixed(0)}% em relação ao mês anterior.`,
        value: `${pct.toFixed(0)}%`,
      });
    } else {
      insights.push({
        type: "info",
        title: "Gastos estáveis",
        description: `Gastos praticamente iguais ao mês anterior (${pct > 0 ? "+" : ""}${pct.toFixed(0)}%).`,
      });
    }
  }

  // Top spending categories this month
  const topCategories = db
    .prepare(
      `SELECT category, SUM(ABS(amount)) as total
       FROM transactions
       WHERE type = 'DEBIT' AND date >= date('now', 'start of month') AND ${ecf.sql}
       GROUP BY category
       ORDER BY total DESC
       LIMIT 3`
    )
    .all(...ecf.params) as Array<{ category: string; total: number }>;

  if (topCategories.length > 0) {
    const names = topCategories.map((c) => c.category).join(", ");
    insights.push({
      type: "info",
      title: "Categorias com mais gastos",
      description: `Este mês: ${names}.`,
    });
  }

  // New recurring expenses (appeared 2+ of the last 3 months, but not before that)
  const newRecurring = db
    .prepare(
      `SELECT r.description, r.months_recent, r.avg_amount
       FROM (
         SELECT description,
                COUNT(DISTINCT strftime('%Y-%m', date)) as months_recent,
                AVG(ABS(amount)) as avg_amount
         FROM transactions
         WHERE type = 'DEBIT' AND date >= date('now', '-3 months') AND ${ecf.sql}
         GROUP BY description
         HAVING months_recent >= 2
       ) r
       LEFT JOIN (
         SELECT DISTINCT description
         FROM transactions
         WHERE type = 'DEBIT' AND date < date('now', '-3 months') AND date >= date('now', '-9 months')
       ) old ON r.description = old.description
       WHERE old.description IS NULL
       ORDER BY r.avg_amount DESC
       LIMIT 5`
    )
    .all(...ecf.params) as Array<{ description: string; months_recent: number; avg_amount: number }>;

  if (newRecurring.length > 0) {
    const names = newRecurring.map((r) => r.description).slice(0, 3).join(", ");
    insights.push({
      type: "info",
      title: "Novos gastos recorrentes",
      description: `${newRecurring.length} novos gastos recorrentes nos últimos meses: ${names}.`,
    });
  }

  // Categories growing over time
  const growingCategories = db
    .prepare(
      `WITH monthly AS (
         SELECT category,
                strftime('%Y-%m', date) as month,
                SUM(ABS(amount)) as total
         FROM transactions
         WHERE type = 'DEBIT' AND date >= date('now', '-3 months') AND ${ecf.sql}
         GROUP BY category, month
       ),
       trend AS (
         SELECT category,
                MAX(CASE WHEN month = strftime('%Y-%m', 'now') THEN total ELSE 0 END) as current_month,
                MAX(CASE WHEN month = strftime('%Y-%m', 'now', '-1 month') THEN total ELSE 0 END) as prev_month,
                MAX(CASE WHEN month = strftime('%Y-%m', 'now', '-2 months') THEN total ELSE 0 END) as two_months_ago
         FROM monthly
         GROUP BY category
       )
       SELECT category, current_month, prev_month, two_months_ago
       FROM trend
       WHERE current_month > prev_month AND prev_month > two_months_ago AND current_month > 100
       ORDER BY current_month DESC
       LIMIT 3`
    )
    .all(...ecf.params) as Array<{
    category: string;
    current_month: number;
    prev_month: number;
    two_months_ago: number;
  }>;

  for (const cat of growingCategories) {
    insights.push({
      type: "trend",
      title: `${cat.category} em alta`,
      description: `Gastos em "${cat.category}" vêm aumentando há 3 meses consecutivos.`,
    });
  }

  // Unusual spending (single transaction > 3x average for that category)
  const unusual = db
    .prepare(
      `WITH cat_avg AS (
         SELECT category, AVG(ABS(amount)) as avg_amount
         FROM transactions
         WHERE type = 'DEBIT' AND date >= date('now', '-3 months') AND ${ecf.sql}
         GROUP BY category
         HAVING COUNT(*) >= 5
       )
       SELECT t.description, t.category, ABS(t.amount) as amount, ca.avg_amount, t.date
       FROM transactions t
       JOIN cat_avg ca ON t.category = ca.category
       WHERE t.type = 'DEBIT'
         AND t.date >= date('now', '-1 month')
         AND ABS(t.amount) > ca.avg_amount * 3
         AND t.description NOT LIKE '%GASTOS CARTAO%'
         AND t.description NOT LIKE '%PAGAMENTO%CREDITO%'
         AND t.description NOT LIKE '%DOCTO:%'
         AND ${ecf.sql.replace('category', 't.category')}
       ORDER BY ABS(t.amount) DESC
       LIMIT 3`
    )
    .all(...ecf.params, ...ecf.params) as Array<{
    description: string;
    category: string;
    amount: number;
    avg_amount: number;
    date: string;
  }>;

  for (const u of unusual) {
    insights.push({
      type: "warning",
      title: "Gasto incomum detectado",
      description: `"${u.description}" (${u.category}) em ${u.date} foi ${(u.amount / u.avg_amount).toFixed(1)}x a média da categoria.`,
    });
  }

  return insights;
}
