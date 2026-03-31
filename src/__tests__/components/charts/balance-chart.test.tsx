import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'

vi.mock('recharts', () => ({
  ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="responsive-container">{children}</div>
  ),
  AreaChart: ({ children, data }: { children: React.ReactNode; data: unknown[] }) => (
    <div data-testid="area-chart" data-count={data.length}>{children}</div>
  ),
  Area: ({ dataKey, name }: { dataKey: string; name: string }) => (
    <div data-testid="area" data-key={dataKey} data-name={name} />
  ),
  XAxis: () => <div data-testid="x-axis" />,
  YAxis: () => <div data-testid="y-axis" />,
  CartesianGrid: () => <div data-testid="cartesian-grid" />,
  Tooltip: () => <div data-testid="tooltip" />,
}))

import { BalanceChart } from '@/components/charts/balance-chart'

const sampleData = [
  { date: '2024-01-01', total_balance: 10000 },
  { date: '2024-02-01', total_balance: 12000 },
  { date: '2024-03-01', total_balance: 11500 },
]

describe('BalanceChart', () => {
  it('renders without crashing', () => {
    render(<BalanceChart data={sampleData} />)
    expect(screen.getByTestId('responsive-container')).toBeInTheDocument()
  })

  it('renders an AreaChart', () => {
    render(<BalanceChart data={sampleData} />)
    expect(screen.getByTestId('area-chart')).toBeInTheDocument()
  })

  it('passes formatted data to AreaChart', () => {
    render(<BalanceChart data={sampleData} />)
    expect(screen.getByTestId('area-chart')).toHaveAttribute('data-count', '3')
  })

  it('renders area with balance dataKey', () => {
    render(<BalanceChart data={sampleData} />)
    const area = screen.getByTestId('area')
    expect(area).toHaveAttribute('data-key', 'balance')
    expect(area).toHaveAttribute('data-name', 'Saldo')
  })

  it('renders with empty data', () => {
    render(<BalanceChart data={[]} />)
    expect(screen.getByTestId('area-chart')).toHaveAttribute('data-count', '0')
  })
})
