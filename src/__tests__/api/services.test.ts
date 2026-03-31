import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/db/services", () => ({
  addService: vi.fn(),
  removeService: vi.fn(),
  getAllServices: vi.fn(),
  getServiceSpending: vi.fn(),
}));

import * as services from "@/lib/db/services";
import { GET, POST, DELETE } from "@/app/api/services/route";
import { NextRequest } from "next/server";

const mocked = vi.mocked(services);

describe("GET /api/services", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns services and spending", async () => {
    mocked.getAllServices.mockReturnValue([
      { id: 1, name: "Amazon", domain: "amazon.com.br", keywords: "AMAZON", created_at: "" },
    ]);
    mocked.getServiceSpending.mockReturnValue([
      { name: "Amazon", domain: "amazon.com.br", total: 500, count: 3, recentTransactions: [] },
    ]);

    const res = await GET();
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.data.services).toHaveLength(1);
    expect(json.data.spending).toHaveLength(1);
  });
});

describe("POST /api/services", () => {
  beforeEach(() => vi.clearAllMocks());

  it("adds a service", async () => {
    const req = new NextRequest("http://localhost/api/services", {
      method: "POST",
      body: JSON.stringify({ name: "Amazon", domain: "amazon.com.br", keywords: "AMAZON,AMZN" }),
    });
    const res = await POST(req);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(mocked.addService).toHaveBeenCalledWith({
      name: "Amazon",
      domain: "amazon.com.br",
      keywords: "AMAZON,AMZN",
    });
  });

  it("returns 400 when name is missing", async () => {
    const req = new NextRequest("http://localhost/api/services", {
      method: "POST",
      body: JSON.stringify({ domain: "amazon.com.br", keywords: "AMAZON" }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });
});

describe("DELETE /api/services", () => {
  beforeEach(() => vi.clearAllMocks());

  it("removes a service by id", async () => {
    const req = new NextRequest("http://localhost/api/services", {
      method: "DELETE",
      body: JSON.stringify({ id: 5 }),
    });
    const res = await DELETE(req);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(mocked.removeService).toHaveBeenCalledWith(5);
  });

  it("returns 400 when id is missing", async () => {
    const req = new NextRequest("http://localhost/api/services", {
      method: "DELETE",
      body: JSON.stringify({}),
    });
    const res = await DELETE(req);
    expect(res.status).toBe(400);
  });
});
