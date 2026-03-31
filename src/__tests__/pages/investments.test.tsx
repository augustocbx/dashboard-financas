import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";

vi.mock("recharts", () => ({
  ResponsiveContainer: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  PieChart: ({ children }: { children: React.ReactNode }) => <div data-testid="pie-chart">{children}</div>,
  Pie: () => <div data-testid="pie" />,
  Cell: () => <div />,
  Tooltip: () => <div />,
  Legend: () => <div />,
}));

import InvestmentsPage from "@/app/investments/page";

function mockFetch(data: unknown) {
  vi.stubGlobal(
    "fetch",
    vi.fn(() =>
      Promise.resolve({ json: () => Promise.resolve({ success: true, data }) })
    ) as unknown as typeof fetch
  );
}

describe("InvestmentsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows loading state initially", () => {
    mockFetch({ investments: [], totalInvested: 0 });
    render(<InvestmentsPage />);
    expect(screen.getByText("Carregando...")).toBeInTheDocument();
  });

  it("shows empty state when no investments", async () => {
    mockFetch({ investments: [], totalInvested: 0 });
    render(<InvestmentsPage />);
    await waitFor(() => {
      expect(screen.getByText(/Nenhum investimento/)).toBeInTheDocument();
    });
  });

  it("renders total invested", async () => {
    mockFetch({
      investments: [
        { category: "Renda fixa", applied: 30000, redeemed: 5000, balance: 25000 },
      ],
      totalInvested: 25000,
    });
    render(<InvestmentsPage />);
    await waitFor(() => {
      expect(screen.getByText("Total Investido")).toBeInTheDocument();
      expect(screen.getAllByText(/25\.000/).length).toBeGreaterThan(0);
    });
  });

  it("renders investment positions with category names", async () => {
    mockFetch({
      investments: [
        { category: "Renda fixa", applied: 30000, redeemed: 5000, balance: 25000 },
        { category: "Fundos multimercado", applied: 20000, redeemed: 0, balance: 20000 },
      ],
      totalInvested: 45000,
    });
    render(<InvestmentsPage />);
    await waitFor(() => {
      expect(screen.getByText("Renda fixa")).toBeInTheDocument();
      expect(screen.getByText("Fundos multimercado")).toBeInTheDocument();
    });
  });

  it("shows applied and redeemed amounts", async () => {
    mockFetch({
      investments: [
        { category: "Renda fixa", applied: 30000, redeemed: 5000, balance: 25000 },
      ],
      totalInvested: 25000,
    });
    render(<InvestmentsPage />);
    await waitFor(() => {
      expect(screen.getByText(/Aplicado:/)).toBeInTheDocument();
      expect(screen.getByText(/Resgatado:/)).toBeInTheDocument();
    });
  });
});
