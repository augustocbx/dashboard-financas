import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'

vi.mock('recharts', () => ({
  ResponsiveContainer: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  BarChart: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  Bar: () => <div />,
  XAxis: () => <div />,
  YAxis: () => <div />,
  CartesianGrid: () => <div />,
  Tooltip: () => <div />,
  Legend: () => <div />,
  PieChart: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  Pie: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  Cell: () => <div />,
  AreaChart: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  Area: () => <div />,
}))

import DashboardPage from '@/app/page'

const mockDashboardData = {
  success: true,
  data: {
    totalBalance: 50000,
    totalInvested: 20000,
    totalExpenses: 8000,
    totalIncome: 12000,
    expensesByCategory: [
      { category: 'Food', total: 2000, count: 15 },
      { category: 'Transport', total: 1000, count: 10 },
    ],
    monthlyTotals: [
      { month: '2024-01', income: 12000, expenses: 8000 },
    ],
    balanceHistory: [
      { date: '2024-01-01', total_balance: 50000 },
    ],
    insights: [
      { type: 'warning', title: 'High Spending', description: 'You spent a lot this month', value: 'R$ 8.000' },
      { type: 'success', title: 'Savings Up', description: 'Good saving rate' },
    ],
    lastSync: { completed_at: '2024-03-15T10:00:00Z' },
  },
}

function mockFetchSuccess(data: unknown) {
  global.fetch = vi.fn().mockResolvedValue({
    json: () => Promise.resolve(data),
  })
}

beforeEach(() => {
  vi.restoreAllMocks()
})

describe('DashboardPage', () => {
  it('shows loading state initially', () => {
    global.fetch = vi.fn().mockReturnValue(new Promise(() => {}))
    render(<DashboardPage />)
    expect(screen.getByText('Carregando painel...')).toBeInTheDocument()
  })

  it('shows error state on fetch failure', async () => {
    global.fetch = vi.fn().mockRejectedValue(new Error('Network error'))
    render(<DashboardPage />)
    await waitFor(() => {
      expect(screen.getByText('Network error')).toBeInTheDocument()
    })
  })

  it('shows error state when API returns error', async () => {
    mockFetchSuccess({ success: false, error: 'Database unavailable' })
    render(<DashboardPage />)
    await waitFor(() => {
      expect(screen.getByText('Database unavailable')).toBeInTheDocument()
    })
  })

  it('shows fallback error message when data is null', async () => {
    mockFetchSuccess({ success: false })
    render(<DashboardPage />)
    await waitFor(() => {
      expect(screen.getByText('Falha ao carregar dados')).toBeInTheDocument()
    })
  })

  it('renders dashboard title', async () => {
    mockFetchSuccess(mockDashboardData)
    render(<DashboardPage />)
    await waitFor(() => {
      expect(screen.getByText('Painel')).toBeInTheDocument()
    })
  })

  it('renders summary cards with formatted values', async () => {
    mockFetchSuccess(mockDashboardData)
    render(<DashboardPage />)
    await waitFor(() => {
      expect(screen.getByText('Saldo Total')).toBeInTheDocument()
      expect(screen.getByText('Gastos (mês)')).toBeInTheDocument()
      expect(screen.getByText('Receita (mês)')).toBeInTheDocument()
      expect(screen.getByText('Total Investido')).toBeInTheDocument()
    })
  })

  it('renders chart section titles', async () => {
    mockFetchSuccess(mockDashboardData)
    render(<DashboardPage />)
    await waitFor(() => {
      expect(screen.getByText('Receitas vs Gastos Mensais')).toBeInTheDocument()
      expect(screen.getByText('Gastos por Categoria')).toBeInTheDocument()
    })
  })

  it('renders balance history chart', async () => {
    mockFetchSuccess(mockDashboardData)
    render(<DashboardPage />)
    await waitFor(() => {
      expect(screen.getByText('Evolução do Saldo')).toBeInTheDocument()
    })
  })

  it('renders insights section', async () => {
    mockFetchSuccess(mockDashboardData)
    render(<DashboardPage />)
    await waitFor(() => {
      expect(screen.getByText('Insights')).toBeInTheDocument()
      expect(screen.getByText('High Spending')).toBeInTheDocument()
      expect(screen.getByText('You spent a lot this month')).toBeInTheDocument()
      expect(screen.getByText('R$ 8.000')).toBeInTheDocument()
      expect(screen.getByText('Savings Up')).toBeInTheDocument()
    })
  })

  it('renders last sync timestamp', async () => {
    mockFetchSuccess(mockDashboardData)
    render(<DashboardPage />)
    await waitFor(() => {
      expect(screen.getByText(/Última sync:/)).toBeInTheDocument()
    })
  })

  it('does not render balance history when data is empty', async () => {
    const data = {
      ...mockDashboardData,
      data: {
        ...mockDashboardData.data,
        balanceHistory: [],
      },
    }
    mockFetchSuccess(data)
    render(<DashboardPage />)
    await waitFor(() => {
      expect(screen.getByText('Painel')).toBeInTheDocument()
    })
    expect(screen.queryByText('Evolução do Saldo')).not.toBeInTheDocument()
  })

  it('does not render insights when empty', async () => {
    const data = {
      ...mockDashboardData,
      data: {
        ...mockDashboardData.data,
        insights: [],
      },
    }
    mockFetchSuccess(data)
    render(<DashboardPage />)
    await waitFor(() => {
      expect(screen.getByText('Painel')).toBeInTheDocument()
    })
    expect(screen.queryByText('Insights')).not.toBeInTheDocument()
  })
})
