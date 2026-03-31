import { NextResponse } from "next/server";
import * as db from "@/lib/db/queries";
import { generateInsights } from "@/lib/insights";
import { format, startOfMonth } from "date-fns";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const now = new Date();
    const monthStart = format(startOfMonth(now), "yyyy-MM-dd");
    const today = format(now, "yyyy-MM-dd");

    const accounts = db.getAllAccounts();
    const totalBalance = accounts
      .filter((a) => a.account_type === "BANK")
      .reduce((sum, a) => sum + a.balance, 0);
    const totalInvested = accounts
      .filter((a) => a.account_type === "INVESTMENT")
      .reduce((sum, a) => sum + a.balance, 0);

    const totalExpenses = db.getTotalExpenses(monthStart, today);
    const totalIncome = db.getTotalIncome(monthStart, today);
    const expensesByCategory = db.getExpensesByCategory(monthStart, today);
    const monthlyTotals = db.getMonthlyTotals(12);
    const balanceHistory = db.getBalanceHistory(12);
    const insights = generateInsights();
    const lastSync = db.getLastSync();

    return NextResponse.json({
      success: true,
      data: {
        totalBalance,
        totalInvested,
        totalExpenses,
        totalIncome,
        accounts,
        expensesByCategory,
        monthlyTotals,
        balanceHistory,
        insights,
        lastSync,
      },
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to load dashboard";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
