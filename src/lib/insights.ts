import { getDb } from "./db/schema";

export interface Insight {
  type: "warning" | "info" | "success" | "trend";
  title: string;
  description: string;
  value?: string;
}

export function generateInsights(): Insight[] {
  const insights: Insight[] = [];
  const db = getDb();

  // Month-over-month comparison
  const momData = db
    .prepare(
      `SELECT
         strftime('%Y-%m', date) as month,
         SUM(CASE WHEN type = 'DEBIT' THEN ABS(amount) ELSE 0 END) as expenses,
         SUM(CASE WHEN type = 'CREDIT' THEN amount ELSE 0 END) as income
       FROM transactions
       WHERE date >= date('now', '-2 months')
       GROUP BY month
       ORDER BY month DESC
       LIMIT 2`
    )
    .all() as Array<{ month: string; expenses: number; income: number }>;

  if (momData.length === 2) {
    const [current, previous] = momData;
    const change = current.expenses - previous.expenses;
    const pct = previous.expenses > 0 ? (change / previous.expenses) * 100 : 0;

    if (pct > 10) {
      insights.push({
        type: "warning",
        title: "Spending increased",
        description: `Expenses increased ${pct.toFixed(0)}% compared to last month (${current.month} vs ${previous.month}).`,
        value: `+${pct.toFixed(0)}%`,
      });
    } else if (pct < -10) {
      insights.push({
        type: "success",
        title: "Spending decreased",
        description: `Expenses decreased ${Math.abs(pct).toFixed(0)}% compared to last month.`,
        value: `${pct.toFixed(0)}%`,
      });
    } else {
      insights.push({
        type: "info",
        title: "Spending stable",
        description: `Expenses are roughly the same as last month (${pct > 0 ? "+" : ""}${pct.toFixed(0)}%).`,
      });
    }
  }

  // Top spending categories this month
  const topCategories = db
    .prepare(
      `SELECT category, SUM(ABS(amount)) as total
       FROM transactions
       WHERE type = 'DEBIT' AND date >= date('now', 'start of month')
       GROUP BY category
       ORDER BY total DESC
       LIMIT 3`
    )
    .all() as Array<{ category: string; total: number }>;

  if (topCategories.length > 0) {
    const names = topCategories.map((c) => c.category).join(", ");
    insights.push({
      type: "info",
      title: "Top spending categories",
      description: `This month: ${names}.`,
    });
  }

  // Recurring expenses detection (same description appearing 3+ months)
  const recurring = db
    .prepare(
      `SELECT description, COUNT(DISTINCT strftime('%Y-%m', date)) as months, AVG(ABS(amount)) as avg_amount
       FROM transactions
       WHERE type = 'DEBIT' AND date >= date('now', '-6 months')
       GROUP BY description
       HAVING months >= 3
       ORDER BY avg_amount DESC
       LIMIT 5`
    )
    .all() as Array<{ description: string; months: number; avg_amount: number }>;

  if (recurring.length > 0) {
    insights.push({
      type: "info",
      title: "Recurring expenses detected",
      description: `${recurring.length} recurring expenses found. Top: ${recurring[0].description}.`,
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
         WHERE type = 'DEBIT' AND date >= date('now', '-3 months')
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
    .all() as Array<{
    category: string;
    current_month: number;
    prev_month: number;
    two_months_ago: number;
  }>;

  for (const cat of growingCategories) {
    insights.push({
      type: "trend",
      title: `${cat.category} trending up`,
      description: `Spending in "${cat.category}" has been increasing for 3 consecutive months.`,
    });
  }

  // Unusual spending (single transaction > 3x average for that category)
  const unusual = db
    .prepare(
      `WITH cat_avg AS (
         SELECT category, AVG(ABS(amount)) as avg_amount
         FROM transactions
         WHERE type = 'DEBIT' AND date >= date('now', '-3 months')
         GROUP BY category
         HAVING COUNT(*) >= 5
       )
       SELECT t.description, t.category, ABS(t.amount) as amount, ca.avg_amount, t.date
       FROM transactions t
       JOIN cat_avg ca ON t.category = ca.category
       WHERE t.type = 'DEBIT'
         AND t.date >= date('now', '-1 month')
         AND ABS(t.amount) > ca.avg_amount * 3
       ORDER BY ABS(t.amount) DESC
       LIMIT 3`
    )
    .all() as Array<{
    description: string;
    category: string;
    amount: number;
    avg_amount: number;
    date: string;
  }>;

  for (const u of unusual) {
    insights.push({
      type: "warning",
      title: "Unusual spending detected",
      description: `"${u.description}" (${u.category}) on ${u.date} was ${(u.amount / u.avg_amount).toFixed(1)}x the category average.`,
    });
  }

  return insights;
}
