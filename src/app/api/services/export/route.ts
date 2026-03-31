import { NextResponse } from "next/server";
import { getServiceSpending } from "@/lib/db/services";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const spending = getServiceSpending(undefined, undefined, 99999);

    const header = "Serviço,Domínio,Data,Descrição,Valor\n";
    const rows: string[] = [];

    for (const s of spending) {
      for (const tx of s.recentTransactions) {
        const desc = tx.description.replace(/"/g, '""');
        rows.push(
          `"${s.name}","${s.domain ?? ""}","${tx.date.slice(0, 10)}","${desc}",${Math.abs(tx.amount).toFixed(2)}`
        );
      }
    }

    const csv = header + rows.join("\n");

    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="servicos-transacoes.csv"`,
      },
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Export failed";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
