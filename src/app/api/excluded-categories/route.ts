import { NextRequest, NextResponse } from "next/server";
import * as db from "@/lib/db/queries";

export const dynamic = "force-dynamic";

export async function GET() {
  const categories = db.getExcludedCategories();
  const allCategories = db.getCategories();
  return NextResponse.json({ success: true, data: { excluded: categories, all: allCategories } });
}

export async function POST(request: NextRequest) {
  const { category } = await request.json();
  if (!category) {
    return NextResponse.json({ success: false, error: "Categoria obrigatória" }, { status: 400 });
  }
  db.addExcludedCategory(category);
  return NextResponse.json({ success: true });
}

export async function DELETE(request: NextRequest) {
  const { category } = await request.json();
  if (!category) {
    return NextResponse.json({ success: false, error: "Categoria obrigatória" }, { status: 400 });
  }
  db.removeExcludedCategory(category);
  return NextResponse.json({ success: true });
}
