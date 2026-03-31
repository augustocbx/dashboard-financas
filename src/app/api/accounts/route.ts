import { NextResponse } from "next/server";
import * as db from "@/lib/db/queries";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const accounts = db.getAllAccounts();
    return NextResponse.json({ success: true, data: { accounts } });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to load accounts";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
