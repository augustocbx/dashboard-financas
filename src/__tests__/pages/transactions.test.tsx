import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'

import TransactionsPage from '@/app/transactions/page'

const mockTransactionsData = {
  success: true,
  data: {
    transactions: [
      {
        id: 'tx1',
        description: 'Grocery Store',
        category: 'Food',
        amount: 150.50,
        date: '2024-03-15',
        type: 'DEBIT',
        status: 'POSTED',
        account_name: 'Checking',
      },
      {
        id: 'tx2',
        description: 'Salary',
        category: 'Income',
        amount: 5000,
        date: '2024-03-01',
        type: 'CREDIT',
        status: 'POSTED',
        account_name: 'Checking',
      },
    ],
    total: 45,
    categories: ['Food', 'Income', 'Transport'],
    accountNames: ['Checking', 'Savings'],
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

describe('TransactionsPage', () => {
  it('shows loading state initially', () => {
    global.fetch = vi.fn().mockReturnValue(new Promise(() => {}))
    render(<TransactionsPage />)
    expect(screen.getByText('Carregando...')).toBeInTheDocument()
  })

  it('shows empty state when no transactions', async () => {
    mockFetchSuccess({
      success: true,
      data: { transactions: [], total: 0, categories: [], accountNames: [] },
    })
    render(<TransactionsPage />)
    await waitFor(() => {
      expect(screen.getByText('Nenhuma transação encontrada')).toBeInTheDocument()
    })
  })

  it('renders page title', async () => {
    mockFetchSuccess(mockTransactionsData)
    render(<TransactionsPage />)
    await waitFor(() => {
      expect(screen.getByText('Transações')).toBeInTheDocument()
    })
  })

  it('renders table headers', async () => {
    mockFetchSuccess(mockTransactionsData)
    render(<TransactionsPage />)
    await waitFor(() => {
      expect(screen.getByText('Data')).toBeInTheDocument()
      expect(screen.getByText('Descrição')).toBeInTheDocument()
      expect(screen.getByText('Categoria')).toBeInTheDocument()
      expect(screen.getByText('Conta')).toBeInTheDocument()
      expect(screen.getByText('Valor')).toBeInTheDocument()
    })
  })

  it('renders transaction descriptions', async () => {
    mockFetchSuccess(mockTransactionsData)
    render(<TransactionsPage />)
    await waitFor(() => {
      expect(screen.getByText('Grocery Store')).toBeInTheDocument()
      expect(screen.getByText('Salary')).toBeInTheDocument()
    })
  })

  it('renders transaction categories as badges', async () => {
    mockFetchSuccess(mockTransactionsData)
    render(<TransactionsPage />)
    await waitFor(() => {
      // "Food" appears both in the filter dropdown and in the table as a badge
      const foodElements = screen.getAllByText('Food')
      expect(foodElements.length).toBeGreaterThanOrEqual(2) // option + badge
      const badge = foodElements.find(
        (el) => el.className.includes('rounded-full')
      )
      expect(badge).toBeDefined()
    })
  })

  it('renders account names', async () => {
    mockFetchSuccess(mockTransactionsData)
    render(<TransactionsPage />)
    await waitFor(() => {
      const checkingCells = screen.getAllByText('Checking')
      expect(checkingCells.length).toBeGreaterThan(0)
    })
  })

  it('renders pagination when total exceeds page size', async () => {
    mockFetchSuccess(mockTransactionsData)
    render(<TransactionsPage />)
    await waitFor(() => {
      // total=45, pageSize=30, so 2 pages
      expect(screen.getByText('45 transações')).toBeInTheDocument()
      expect(screen.getByText('1 / 2')).toBeInTheDocument()
    })
  })

  it('does not render pagination when total fits in one page', async () => {
    mockFetchSuccess({
      success: true,
      data: {
        transactions: mockTransactionsData.data.transactions,
        total: 2,
        categories: ['Food'],
        accountNames: ['Checking'],
      },
    })
    render(<TransactionsPage />)
    await waitFor(() => {
      expect(screen.getByText('Grocery Store')).toBeInTheDocument()
    })
    expect(screen.queryByText('1 / 1')).not.toBeInTheDocument()
  })

  it('renders filter controls', async () => {
    mockFetchSuccess(mockTransactionsData)
    render(<TransactionsPage />)
    await waitFor(() => {
      expect(screen.getByText('Limpar')).toBeInTheDocument()
      expect(screen.getByText('Todas categorias')).toBeInTheDocument()
      expect(screen.getByText('Todas contas')).toBeInTheDocument()
      expect(screen.getByText('Todos tipos')).toBeInTheDocument()
    })
  })

  it('calls fetch with updated params when filter changes', async () => {
    mockFetchSuccess(mockTransactionsData)
    render(<TransactionsPage />)

    await waitFor(() => {
      expect(screen.getByText('Grocery Store')).toBeInTheDocument()
    })

    const selects = screen.getAllByRole('combobox')
    // The type filter is the last select
    const typeSelect = selects[selects.length - 1]
    fireEvent.change(typeSelect, { target: { value: 'DEBIT' } })

    await waitFor(() => {
      const calls = (global.fetch as ReturnType<typeof vi.fn>).mock.calls
      const lastCall = calls[calls.length - 1][0] as string
      expect(lastCall).toContain('type=DEBIT')
    })
  })

  it('navigates pages with pagination buttons', async () => {
    mockFetchSuccess(mockTransactionsData)
    render(<TransactionsPage />)

    await waitFor(() => {
      expect(screen.getByText('1 / 2')).toBeInTheDocument()
    })

    // Click next page
    const buttons = screen.getAllByRole('button')
    const nextButton = buttons.find(btn => !btn.hasAttribute('disabled') && btn.querySelector('svg'))
    if (nextButton) {
      fireEvent.click(nextButton)
    }

    await waitFor(() => {
      const calls = (global.fetch as ReturnType<typeof vi.fn>).mock.calls
      const lastCall = calls[calls.length - 1][0] as string
      expect(lastCall).toContain('offset=30')
    })
  })
})
