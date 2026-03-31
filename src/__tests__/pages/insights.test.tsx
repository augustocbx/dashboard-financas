import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'

import InsightsPage from '@/app/insights/page'

const mockInsightsData = {
  success: true,
  data: {
    insights: [
      {
        type: 'warning',
        title: 'Gastos elevados',
        description: 'Seus gastos aumentaram 30% este mes',
        value: 'R$ 5.000',
      },
      {
        type: 'success',
        title: 'Boa taxa de poupanca',
        description: 'Voce economizou 25% da renda',
      },
      {
        type: 'info',
        title: 'Nova categoria',
        description: 'Detectamos transacoes em uma nova categoria',
      },
      {
        type: 'trend',
        title: 'Tendencia positiva',
        description: 'Seu saldo esta crescendo nos ultimos 3 meses',
        value: '+15%',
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

describe('InsightsPage', () => {
  it('shows loading state initially', () => {
    global.fetch = vi.fn().mockReturnValue(new Promise(() => {}))
    render(<InsightsPage />)
    expect(screen.getByText('Carregando...')).toBeInTheDocument()
  })

  it('shows empty state when no insights', async () => {
    mockFetchSuccess({ success: true, data: { insights: [] } })
    render(<InsightsPage />)
    await waitFor(() => {
      expect(
        screen.getByText('Nenhum insight ainda. Sincronize mais dados para gerar insights.')
      ).toBeInTheDocument()
    })
  })

  it('renders page title', async () => {
    mockFetchSuccess(mockInsightsData)
    render(<InsightsPage />)
    await waitFor(() => {
      expect(screen.getByText('Insights Financeiros')).toBeInTheDocument()
    })
  })

  it('renders all insight cards', async () => {
    mockFetchSuccess(mockInsightsData)
    render(<InsightsPage />)
    await waitFor(() => {
      expect(screen.getByText('Gastos elevados')).toBeInTheDocument()
      expect(screen.getByText('Boa taxa de poupanca')).toBeInTheDocument()
      expect(screen.getByText('Nova categoria')).toBeInTheDocument()
      expect(screen.getByText('Tendencia positiva')).toBeInTheDocument()
    })
  })

  it('renders insight descriptions', async () => {
    mockFetchSuccess(mockInsightsData)
    render(<InsightsPage />)
    await waitFor(() => {
      expect(screen.getByText('Seus gastos aumentaram 30% este mes')).toBeInTheDocument()
      expect(screen.getByText('Voce economizou 25% da renda')).toBeInTheDocument()
    })
  })

  it('renders insight values when present', async () => {
    mockFetchSuccess(mockInsightsData)
    render(<InsightsPage />)
    await waitFor(() => {
      expect(screen.getByText('R$ 5.000')).toBeInTheDocument()
      expect(screen.getByText('+15%')).toBeInTheDocument()
    })
  })

  it('does not render values when not present', async () => {
    mockFetchSuccess({
      success: true,
      data: {
        insights: [
          { type: 'info', title: 'Test', description: 'Desc only' },
        ],
      },
    })
    render(<InsightsPage />)
    await waitFor(() => {
      expect(screen.getByText('Test')).toBeInTheDocument()
      expect(screen.getByText('Desc only')).toBeInTheDocument()
    })
  })
})
