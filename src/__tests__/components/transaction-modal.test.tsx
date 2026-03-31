import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";

// Mock recharts globally to prevent errors
vi.mock("recharts", () => ({
  ResponsiveContainer: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  BarChart: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  Bar: () => <div />,
  PieChart: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  Pie: () => <div />,
  AreaChart: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  Area: () => <div />,
  Cell: () => <div />,
  XAxis: () => <div />,
  YAxis: () => <div />,
  CartesianGrid: () => <div />,
  Tooltip: () => <div />,
  Legend: () => <div />,
}));

import { TransactionModal } from "@/components/transaction-modal";

const mockTransactions = [
  {
    id: "1",
    description: "Supermercado Extra",
    category: "Supermercado",
    amount: -150.5,
    date: "2026-02-05",
    type: "DEBIT",
    status: "POSTED",
    account_name: "Bradesco",
  },
  {
    id: "2",
    description: "Salario",
    category: "Salário",
    amount: 5000,
    date: "2026-02-01",
    type: "CREDIT",
    status: "POSTED",
    account_name: "Itau",
  },
];

describe("TransactionModal", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string) => {
        if (url.includes("excluded-categories")) {
          return Promise.resolve({
            json: () => Promise.resolve({ success: true, data: { excluded: [] } }),
          });
        }
        return Promise.resolve({
          json: () =>
            Promise.resolve({
              success: true,
              data: { transactions: mockTransactions, total: 2 },
            }),
        });
      }) as unknown as typeof fetch
    );
  });

  it("renders nothing when month is null", () => {
    const { container } = render(
      <TransactionModal month={null} onClose={() => {}} />
    );
    expect(container.innerHTML).toBe("");
  });

  it("renders modal with month title when month is provided", async () => {
    render(<TransactionModal month="2026-02" onClose={() => {}} />);
    await waitFor(() => {
      expect(screen.getByText(/02\/2026/)).toBeInTheDocument();
    });
  });

  it("fetches transactions for the given month", async () => {
    render(<TransactionModal month="2026-02" onClose={() => {}} />);
    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("startDate=2026-02-01")
      );
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("endDate=2026-02-28")
      );
    });
  });

  it("displays fetched transactions", async () => {
    render(<TransactionModal month="2026-02" onClose={() => {}} />);
    await waitFor(() => {
      expect(screen.getByText("Supermercado Extra")).toBeInTheDocument();
      expect(screen.getByText("Salario")).toBeInTheDocument();
    });
  });

  it("calls onClose when close button is clicked", async () => {
    const onClose = vi.fn();
    render(<TransactionModal month="2026-02" onClose={onClose} />);
    await waitFor(() => {
      expect(screen.getByText("Supermercado Extra")).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: /fechar/i }));
    expect(onClose).toHaveBeenCalled();
  });

  it("calls onClose when backdrop is clicked", async () => {
    const onClose = vi.fn();
    render(<TransactionModal month="2026-02" onClose={onClose} />);
    await waitFor(() => {
      expect(screen.getByText("Supermercado Extra")).toBeInTheDocument();
    });
    fireEvent.click(screen.getByTestId("modal-backdrop"));
    expect(onClose).toHaveBeenCalled();
  });
});
