import { NextResponse } from "next/server";
import { queryPierreMcp } from "@/lib/mcp/client";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST() {
  try {
    const result = await queryPierreMcp(
      `Use Pierre Finance MCP tools to get the user's full investment portfolio.
       Return ONLY a valid JSON object with this exact structure, no other text:
       {"totalInvested": <number>, "investments": [{"name": "<string>", "type": "<string>", "balance": <number>}]}
       Include all investment positions (stocks, CDBs, funds, etc).`
    );

    // Try to extract JSON from the response
    const jsonMatch = result.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return NextResponse.json({
        success: false,
        error: "Could not parse MCP response",
        raw: result.slice(0, 500),
      }, { status: 500 });
    }

    const data = JSON.parse(jsonMatch[0]);
    return NextResponse.json({ success: true, data });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "MCP investment query failed";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
