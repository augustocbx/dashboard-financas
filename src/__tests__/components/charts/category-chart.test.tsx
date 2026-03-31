import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'

vi.mock('recharts', () => ({
  ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="responsive-container">{children}</div>
  ),
  PieChart: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="pie-chart">{children}</div>
  ),
  Pie: ({ data, children }: { data: unknown[]; children: React.ReactNode }) => (
    <div data-testid="pie" data-count={data.length}>{children}</div>
  ),
  Cell: ({ fill }: { fill: string }) => <div data-testid="cell" data-fill={fill} />,
  Tooltip: () => <div data-testid="tooltip" />,
}))

import { CategoryChart } from '@/components/charts/category-chart'

const sampleData = [
  { category: 'Food', total: 1000, count: 10 },
  { category: 'Transport', total: 500, count: 5 },
  { category: 'Entertainment', total: 300, count: 3 },
]

const manyCategories = [
  { category: 'Cat1', total: 1000, count: 10 },
  { category: 'Cat2', total: 900, count: 9 },
  { category: 'Cat3', total: 800, count: 8 },
  { category: 'Cat4', total: 700, count: 7 },
  { category: 'Cat5', total: 600, count: 6 },
  { category: 'Cat6', total: 500, count: 5 },
  { category: 'Cat7', total: 400, count: 4 },
  { category: 'Cat8', total: 300, count: 3 },
  { category: 'Cat9', total: 200, count: 2 },
]

describe('CategoryChart', () => {
  it('renders without crashing', () => {
    render(<CategoryChart data={sampleData} />)
    expect(screen.getByTestId('pie-chart')).toBeInTheDocument()
  })

  it('renders category labels in the legend area', () => {
    render(<CategoryChart data={sampleData} />)
    expect(screen.getByText('Food')).toBeInTheDocument()
    expect(screen.getByText('Transport')).toBeInTheDocument()
    expect(screen.getByText('Entertainment')).toBeInTheDocument()
  })

  it('renders percentages in the legend', () => {
    render(<CategoryChart data={sampleData} />)
    // Food = 1000/(1000+500+300) = 56%
    expect(screen.getByText('56%')).toBeInTheDocument()
  })

  it('groups categories beyond top 6 into "Outros"', () => {
    render(<CategoryChart data={manyCategories} />)
    expect(screen.getByText('Outros')).toBeInTheDocument()
    // Cat7, Cat8, Cat9 should not appear as individual labels
    expect(screen.queryByText('Cat7')).not.toBeInTheDocument()
    expect(screen.queryByText('Cat8')).not.toBeInTheDocument()
    expect(screen.queryByText('Cat9')).not.toBeInTheDocument()
  })

  it('does not show "Outros" when 6 or fewer categories', () => {
    render(<CategoryChart data={sampleData} />)
    expect(screen.queryByText('Outros')).not.toBeInTheDocument()
  })

  it('renders formatted currency values', () => {
    render(<CategoryChart data={sampleData} />)
    // formatCurrency for 1000 in BRL
    expect(screen.getByText('R$ 1.000,00')).toBeInTheDocument()
  })

  it('renders correct number of pie slices', () => {
    render(<CategoryChart data={sampleData} />)
    expect(screen.getByTestId('pie')).toHaveAttribute('data-count', '3')
  })

  it('groups "Outros" and counts correctly with many categories', () => {
    render(<CategoryChart data={manyCategories} />)
    // Top 6 + Outros = 7 items
    expect(screen.getByTestId('pie')).toHaveAttribute('data-count', '7')
  })
})
