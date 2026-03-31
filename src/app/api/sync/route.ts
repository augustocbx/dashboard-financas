import { NextResponse } from "next/server";
import { syncAll } from "@/lib/sync";

export async function POST() {
  try {
    const results = await syncAll();
    return NextResponse.json({ success: true, data: results });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Sync failed";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
