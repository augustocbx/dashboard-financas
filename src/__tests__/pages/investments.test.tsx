import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'

vi.mock('recharts', () => ({
  ResponsiveContainer: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  PieChart: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  Pie: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  Cell: () => <div />,
  Tooltip: () => <div />,
  Legend: () => <div />,
}))

import InvestmentsPage from '@/app/investments/page'

const mockInvestmentsData = {
  success: true,
  data: {
    investments: [
      {
        account_id: 'inv1',
        provider_code: 'XP',
        account_name: 'Renda Fixa',
        balance: 30000,
        currency_code: 'BRL',
        marketing_name: 'CDB XP',
      },
      {
        account_id: 'inv2',
        provider_code: 'NUBANK',
        account_name: 'Acoes',
        balance: 20000,
        currency_code: 'BRL',
        marketing_name: '',
      },
    ],
    totalInvested: 50000,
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

describe('InvestmentsPage', () => {
  it('shows loading state initially', () => {
    global.fetch = vi.fn().mockReturnValue(new Promise(() => {}))
    render(<InvestmentsPage />)
    expect(screen.getByText('Carregando...')).toBeInTheDocument()
  })

  it('shows empty state when no investments', async () => {
    mockFetchSuccess({
      success: true,
      data: { investments: [], totalInvested: 0 },
    })
    render(<InvestmentsPage />)
    await waitFor(() => {
      expect(
        screen.getByText('Nenhum investimento encontrado. Sincronize com Pierre para começar.')
      ).toBeInTheDocument()
    })
  })

  it('renders page title', async () => {
    mockFetchSuccess(mockInvestmentsData)
    render(<InvestmentsPage />)
    await waitFor(() => {
      expect(screen.getByText('Investimentos')).toBeInTheDocument()
    })
  })

  it('renders total invested', async () => {
    mockFetchSuccess(mockInvestmentsData)
    render(<InvestmentsPage />)
    await waitFor(() => {
      expect(screen.getByText('Total Investido')).toBeInTheDocument()
      expect(screen.getByText('R$ 50.000,00')).toBeInTheDocument()
    })
  })

  it('renders investment positions', async () => {
    mockFetchSuccess(mockInvestmentsData)
    render(<InvestmentsPage />)
    await waitFor(() => {
      expect(screen.getByText('Posições')).toBeInTheDocument()
      expect(screen.getByText('Renda Fixa')).toBeInTheDocument()
      expect(screen.getByText('Acoes')).toBeInTheDocument()
    })
  })

  it('renders provider codes', async () => {
    mockFetchSuccess(mockInvestmentsData)
    render(<InvestmentsPage />)
    await waitFor(() => {
      expect(screen.getByText('XP - CDB XP')).toBeInTheDocument()
      expect(screen.getByText('NUBANK')).toBeInTheDocument()
    })
  })

  it('renders individual balances', async () => {
    mockFetchSuccess(mockInvestmentsData)
    render(<InvestmentsPage />)
    await waitFor(() => {
      expect(screen.getByText('R$ 30.000,00')).toBeInTheDocument()
      expect(screen.getByText('R$ 20.000,00')).toBeInTheDocument()
    })
  })

  it('renders distribution chart section', async () => {
    mockFetchSuccess(mockInvestmentsData)
    render(<InvestmentsPage />)
    await waitFor(() => {
      expect(screen.getByText('Distribuição')).toBeInTheDocument()
    })
  })
})
