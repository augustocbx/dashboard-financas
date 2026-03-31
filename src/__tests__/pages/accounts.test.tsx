import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'

import AccountsPage from '@/app/accounts/page'

const mockAccountsData = {
  success: true,
  data: {
    accounts: [
      {
        account_id: 'acc1',
        provider_code: 'NUBANK',
        account_name: 'Conta Corrente',
        account_type: 'BANK',
        account_subtype: 'CHECKING_ACCOUNT',
        balance: 15000,
        currency_code: 'BRL',
        marketing_name: 'NuConta',
        updated_at: '2024-03-15T10:00:00Z',
      },
      {
        account_id: 'acc2',
        provider_code: 'NUBANK',
        account_name: 'Cartao Nubank',
        account_type: 'CREDIT',
        account_subtype: 'CREDIT_CARD',
        balance: -2500,
        currency_code: 'BRL',
        marketing_name: '',
        updated_at: '2024-03-15T10:00:00Z',
      },
      {
        account_id: 'acc3',
        provider_code: 'XP',
        account_name: 'Investimentos XP',
        account_type: 'INVESTMENT',
        account_subtype: 'BROKERAGE',
        balance: 50000,
        currency_code: 'BRL',
        marketing_name: 'XP Investimentos',
        updated_at: '2024-03-15T10:00:00Z',
      },
    ],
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

describe('AccountsPage', () => {
  it('shows loading state initially', () => {
    global.fetch = vi.fn().mockReturnValue(new Promise(() => {}))
    render(<AccountsPage />)
    expect(screen.getByText('Carregando...')).toBeInTheDocument()
  })

  it('shows empty state when no accounts', async () => {
    mockFetchSuccess({ success: true, data: { accounts: [] } })
    render(<AccountsPage />)
    await waitFor(() => {
      expect(
        screen.getByText('Nenhuma conta encontrada. Sincronize com Pierre para começar.')
      ).toBeInTheDocument()
    })
  })

  it('renders page title', async () => {
    mockFetchSuccess(mockAccountsData)
    render(<AccountsPage />)
    await waitFor(() => {
      expect(screen.getByText('Contas')).toBeInTheDocument()
    })
  })

  it('renders grouped account types', async () => {
    mockFetchSuccess(mockAccountsData)
    render(<AccountsPage />)
    await waitFor(() => {
      expect(screen.getByText('Contas Bancárias')).toBeInTheDocument()
      expect(screen.getByText('Cartões de Crédito')).toBeInTheDocument()
      expect(screen.getByText('Investimentos')).toBeInTheDocument()
    })
  })

  it('renders account counts per group', async () => {
    mockFetchSuccess(mockAccountsData)
    render(<AccountsPage />)
    await waitFor(() => {
      // Each group has 1 account
      const counts = screen.getAllByText('(1)')
      expect(counts).toHaveLength(3)
    })
  })

  it('renders account names', async () => {
    mockFetchSuccess(mockAccountsData)
    render(<AccountsPage />)
    await waitFor(() => {
      expect(screen.getByText('Conta Corrente')).toBeInTheDocument()
      expect(screen.getByText('Cartao Nubank')).toBeInTheDocument()
      expect(screen.getByText('Investimentos XP')).toBeInTheDocument()
    })
  })

  it('renders provider codes and subtypes', async () => {
    mockFetchSuccess(mockAccountsData)
    render(<AccountsPage />)
    await waitFor(() => {
      expect(screen.getByText('NUBANK - CHECKING ACCOUNT')).toBeInTheDocument()
      expect(screen.getByText('NUBANK - CREDIT CARD')).toBeInTheDocument()
      expect(screen.getByText('XP - BROKERAGE')).toBeInTheDocument()
    })
  })

  it('renders marketing names when present', async () => {
    mockFetchSuccess(mockAccountsData)
    render(<AccountsPage />)
    await waitFor(() => {
      expect(screen.getByText('NuConta')).toBeInTheDocument()
      expect(screen.getByText('XP Investimentos')).toBeInTheDocument()
    })
  })

  it('renders formatted balances', async () => {
    mockFetchSuccess(mockAccountsData)
    render(<AccountsPage />)
    await waitFor(() => {
      expect(screen.getByText('R$ 15.000,00')).toBeInTheDocument()
      expect(screen.getByText('-R$ 2.500,00')).toBeInTheDocument()
      expect(screen.getByText('R$ 50.000,00')).toBeInTheDocument()
    })
  })
})
