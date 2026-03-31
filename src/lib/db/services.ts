import { getDb } from "./schema";

export interface Service {
  id: number;
  name: string;
  domain: string | null;
  keywords: string;
  created_at: string;
}

export interface ServiceSpending {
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

export function addService(service: {
  name: string;
  domain?: string;
  keywords: string;
}) {
  getDb()
    .prepare("INSERT INTO services (name, domain, keywords) VALUES (?, ?, ?)")
    .run(service.name, service.domain ?? null, service.keywords);
}

export function removeService(id: number) {
  getDb().prepare("DELETE FROM services WHERE id = ?").run(id);
}

export function getAllServices(): Service[] {
  return getDb()
    .prepare("SELECT * FROM services ORDER BY name")
    .all() as Service[];
}

export function getServiceSpending(
  startDate?: string,
  endDate?: string,
  txLimit = 10
): ServiceSpending[] {
  const services = getAllServices();
  if (services.length === 0) return [];

  const db = getDb();
  const results: ServiceSpending[] = [];

  for (const service of services) {
    const keywords = service.keywords.split(",").map((k) => k.trim());

    // Build LIKE conditions for each keyword
    const likeClauses = keywords.map(() => "UPPER(description) LIKE ?").join(" OR ");
    const likeParams = keywords.map((k) => `%${k.toUpperCase()}%`);

    const dateConditions: string[] = [];
    const dateParams: string[] = [];
    if (startDate) {
      dateConditions.push("date >= ?");
      dateParams.push(startDate);
    }
    if (endDate) {
      dateConditions.push("date <= ?");
      dateParams.push(endDate);
    }

    const whereDate = dateConditions.length
      ? ` AND ${dateConditions.join(" AND ")}`
      : "";

    // Aggregate
    const agg = db
      .prepare(
        `SELECT COALESCE(SUM(ABS(amount)), 0) as total, COUNT(*) as count
         FROM transactions
         WHERE type = 'DEBIT' AND (${likeClauses})${whereDate}`
      )
      .get(...likeParams, ...dateParams) as { total: number; count: number };

    // Recent transactions
    const recent = db
      .prepare(
        `SELECT id, description, amount, date
         FROM transactions
         WHERE type = 'DEBIT' AND (${likeClauses})${whereDate}
         ORDER BY date DESC
         LIMIT ?`
      )
      .all(...likeParams, ...dateParams, txLimit) as Array<{
      id: string;
      description: string;
      amount: number;
      date: string;
    }>;

    results.push({
      name: service.name,
      domain: service.domain,
      total: agg.total,
      count: agg.count,
      recentTransactions: recent,
    });
  }

  return results;
}
