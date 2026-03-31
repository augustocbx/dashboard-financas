import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";

// Mock recharts - capture the onClick handler passed to Bar
let capturedBarOnClick: ((data: unknown) => void) | undefined;

vi.mock("recharts", () => ({
  ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="responsive-container">{children}</div>
  ),
  BarChart: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="bar-chart">{children}</div>
  ),
  Bar: (props: { dataKey: string; name: string; onClick?: (data: unknown) => void }) => {
    if (props.onClick) capturedBarOnClick = props.onClick;
    return <div data-testid={`bar-${props.dataKey}`} data-name={props.name} />;
  },
  XAxis: () => <div data-testid="x-axis" />,
  YAxis: () => <div data-testid="y-axis" />,
  CartesianGrid: () => <div data-testid="cartesian-grid" />,
  Tooltip: () => <div data-testid="tooltip" />,
  Legend: () => <div data-testid="legend" />,
}));

import { MonthlyChart } from "@/components/charts/monthly-chart";

const sampleData = [
  { month: "2026-01", income: 5000, expenses: 3000 },
  { month: "2026-02", income: 6000, expenses: 4000 },
  { month: "2026-03", income: 5500, expenses: 3500 },
];

describe("MonthlyChart bar click", () => {
  it("calls onBarClick with full month (YYYY-MM) when a bar is clicked", () => {
    const onBarClick = vi.fn();
    render(<MonthlyChart data={sampleData} onBarClick={onBarClick} />);

    // Simulate recharts bar click - recharts passes the data entry payload
    expect(capturedBarOnClick).toBeDefined();
    capturedBarOnClick!({ month: "02", fullMonth: "2026-02" });

    expect(onBarClick).toHaveBeenCalledWith("2026-02");
  });

  it("does not crash when onBarClick is not provided", () => {
    render(<MonthlyChart data={sampleData} />);
    // Should render without errors even without onBarClick
    expect(screen.getByTestId("bar-chart")).toBeInTheDocument();
  });
});
