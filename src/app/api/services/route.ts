import { NextRequest, NextResponse } from "next/server";
import * as services from "@/lib/db/services";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const allServices = services.getAllServices();
    const spending = services.getServiceSpending();
    return NextResponse.json({
      success: true,
      data: { services: allServices, spending },
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Failed to load services";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const { name, domain, keywords } = await request.json();
    if (!name || !keywords) {
      return NextResponse.json(
        { success: false, error: "Nome e palavras-chave são obrigatórios" },
        { status: 400 }
      );
    }
    services.addService({ name, domain, keywords });
    return NextResponse.json({ success: true });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Failed to add service";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { id } = await request.json();
    if (!id) {
      return NextResponse.json(
        { success: false, error: "ID obrigatório" },
        { status: 400 }
      );
    }
    services.removeService(id);
    return NextResponse.json({ success: true });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Failed to remove service";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
