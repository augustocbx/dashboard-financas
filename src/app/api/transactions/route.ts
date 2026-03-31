import { NextRequest, NextResponse } from "next/server";
import * as db from "@/lib/db/queries";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;

    const excludeParam = params.get("excludeCategories");
    const filters: db.TransactionFilters = {
      startDate: params.get("startDate") || undefined,
      endDate: params.get("endDate") || undefined,
      category: params.get("category") || undefined,
      accountName: params.get("accountName") || undefined,
      type: params.get("type") || undefined,
      excludeCategories: excludeParam ? excludeParam.split(",") : undefined,
      limit: params.get("limit") ? parseInt(params.get("limit")!) : 50,
      offset: params.get("offset") ? parseInt(params.get("offset")!) : 0,
    };

    const result = db.getTransactions(filters);
    const categories = db.getCategories();
    const accountNames = db.getAccountNames();

    return NextResponse.json({
      success: true,
      data: {
        ...result,
        categories,
        accountNames,
      },
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to load transactions";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
