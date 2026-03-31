import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'

vi.mock('recharts', () => ({
  ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="responsive-container">{children}</div>
  ),
  BarChart: ({ children, data }: { children: React.ReactNode; data: unknown[] }) => (
    <div data-testid="bar-chart" data-count={data.length}>{children}</div>
  ),
  Bar: ({ dataKey, name }: { dataKey: string; name: string }) => (
    <div data-testid={`bar-${dataKey}`} data-name={name} />
  ),
  XAxis: () => <div data-testid="x-axis" />,
  YAxis: () => <div data-testid="y-axis" />,
  CartesianGrid: () => <div data-testid="cartesian-grid" />,
  Tooltip: () => <div data-testid="tooltip" />,
  Legend: () => <div data-testid="legend" />,
}))

import { MonthlyChart } from '@/components/charts/monthly-chart'

const sampleData = [
  { month: '2024-01', income: 5000, expenses: 3000 },
  { month: '2024-02', income: 6000, expenses: 4000 },
  { month: '2024-03', income: 5500, expenses: 3500 },
]

describe('MonthlyChart', () => {
  it('renders without crashing', () => {
    render(<MonthlyChart data={sampleData} />)
    expect(screen.getByTestId('responsive-container')).toBeInTheDocument()
  })

  it('renders a BarChart', () => {
    render(<MonthlyChart data={sampleData} />)
    expect(screen.getByTestId('bar-chart')).toBeInTheDocument()
  })

  it('passes formatted data to BarChart', () => {
    render(<MonthlyChart data={sampleData} />)
    expect(screen.getByTestId('bar-chart')).toHaveAttribute('data-count', '3')
  })

  it('renders income and expenses bars', () => {
    render(<MonthlyChart data={sampleData} />)
    expect(screen.getByTestId('bar-income')).toBeInTheDocument()
    expect(screen.getByTestId('bar-expenses')).toBeInTheDocument()
  })

  it('renders income bar with correct name', () => {
    render(<MonthlyChart data={sampleData} />)
    expect(screen.getByTestId('bar-income')).toHaveAttribute('data-name', 'Receita')
  })

  it('renders expenses bar with correct name', () => {
    render(<MonthlyChart data={sampleData} />)
    expect(screen.getByTestId('bar-expenses')).toHaveAttribute('data-name', 'Gastos')
  })

  it('renders with empty data', () => {
    render(<MonthlyChart data={[]} />)
    expect(screen.getByTestId('bar-chart')).toHaveAttribute('data-count', '0')
  })
})
