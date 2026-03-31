import { NextResponse } from "next/server";
import * as db from "@/lib/db/queries";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const investments = db.getAccountsByType("INVESTMENT");
    const totalInvested = investments.reduce((sum, a) => sum + a.balance, 0);

    return NextResponse.json({
      success: true,
      data: { investments, totalInvested },
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to load investments";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
