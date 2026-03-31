import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@/lib/db/queries", () => ({
  getExcludedCategories: vi.fn(),
  getCategories: vi.fn(),
  addExcludedCategory: vi.fn(),
  removeExcludedCategory: vi.fn(),
}));

import { GET, POST, DELETE } from "@/app/api/excluded-categories/route";
import * as db from "@/lib/db/queries";

const mockedDb = vi.mocked(db);

function makeJsonRequest(body: unknown): NextRequest {
  return new NextRequest("http://localhost:3000/api/excluded-categories", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("GET /api/excluded-categories", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns excluded and all categories", async () => {
    mockedDb.getExcludedCategories.mockReturnValue(["Transfers", "Internal"]);
    mockedDb.getCategories.mockReturnValue([
      "Food",
      "Health",
      "Internal",
      "Transport",
      "Transfers",
    ]);

    const response = await GET();
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json.success).toBe(true);
    expect(json.data.excluded).toEqual(["Transfers", "Internal"]);
    expect(json.data.all).toEqual([
      "Food",
      "Health",
      "Internal",
      "Transport",
      "Transfers",
    ]);
  });

  it("returns empty arrays when no categories exist", async () => {
    mockedDb.getExcludedCategories.mockReturnValue([]);
    mockedDb.getCategories.mockReturnValue([]);

    const response = await GET();
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json.data.excluded).toEqual([]);
    expect(json.data.all).toEqual([]);
  });
});

describe("POST /api/excluded-categories", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("adds an excluded category and returns success", async () => {
    const request = makeJsonRequest({ category: "Transfers" });

    const response = await POST(request);
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json).toEqual({ success: true });
    expect(mockedDb.addExcludedCategory).toHaveBeenCalledWith("Transfers");
    expect(mockedDb.addExcludedCategory).toHaveBeenCalledOnce();
  });

  it("returns 400 when category is missing", async () => {
    const request = makeJsonRequest({});

    const response = await POST(request);
    const json = await response.json();

    expect(response.status).toBe(400);
    expect(json).toEqual({
      success: false,
      error: "Categoria obrigatória",
    });
    expect(mockedDb.addExcludedCategory).not.toHaveBeenCalled();
  });

  it("returns 400 when category is empty string", async () => {
    const request = makeJsonRequest({ category: "" });

    const response = await POST(request);
    const json = await response.json();

    expect(response.status).toBe(400);
    expect(json.success).toBe(false);
    expect(mockedDb.addExcludedCategory).not.toHaveBeenCalled();
  });

  it("returns 400 when category is null", async () => {
    const request = makeJsonRequest({ category: null });

    const response = await POST(request);
    const json = await response.json();

    expect(response.status).toBe(400);
    expect(json.success).toBe(false);
  });
});

describe("DELETE /api/excluded-categories", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("removes an excluded category and returns success", async () => {
    const request = new NextRequest(
      "http://localhost:3000/api/excluded-categories",
      {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category: "Transfers" }),
      }
    );

    const response = await DELETE(request);
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json).toEqual({ success: true });
    expect(mockedDb.removeExcludedCategory).toHaveBeenCalledWith("Transfers");
    expect(mockedDb.removeExcludedCategory).toHaveBeenCalledOnce();
  });

  it("returns 400 when category is missing", async () => {
    const request = new NextRequest(
      "http://localhost:3000/api/excluded-categories",
      {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      }
    );

    const response = await DELETE(request);
    const json = await response.json();

    expect(response.status).toBe(400);
    expect(json).toEqual({
      success: false,
      error: "Categoria obrigatória",
    });
    expect(mockedDb.removeExcludedCategory).not.toHaveBeenCalled();
  });

  it("returns 400 when category is empty string", async () => {
    const request = new NextRequest(
      "http://localhost:3000/api/excluded-categories",
      {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category: "" }),
      }
    );

    const response = await DELETE(request);
    const json = await response.json();

    expect(response.status).toBe(400);
    expect(json.success).toBe(false);
    expect(mockedDb.removeExcludedCategory).not.toHaveBeenCalled();
  });
});
