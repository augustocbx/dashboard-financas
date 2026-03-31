import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'

import SettingsPage from '@/app/settings/page'

const mockSettingsData = {
  success: true,
  data: {
    excluded: ['Transferencia', 'Investimento'],
    all: ['Alimentacao', 'Transporte', 'Transferencia', 'Investimento', 'Lazer'],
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

describe('SettingsPage', () => {
  it('shows loading state initially', () => {
    global.fetch = vi.fn().mockReturnValue(new Promise(() => {}))
    render(<SettingsPage />)
    expect(screen.getByText('Carregando...')).toBeInTheDocument()
  })

  it('renders page title', async () => {
    mockFetchSuccess(mockSettingsData)
    render(<SettingsPage />)
    await waitFor(() => {
      expect(screen.getByText('Configurações')).toBeInTheDocument()
    })
  })

  it('renders excluded categories section', async () => {
    mockFetchSuccess(mockSettingsData)
    render(<SettingsPage />)
    await waitFor(() => {
      expect(screen.getByText('Categorias ignoradas')).toBeInTheDocument()
    })
  })

  it('renders description text', async () => {
    mockFetchSuccess(mockSettingsData)
    render(<SettingsPage />)
    await waitFor(() => {
      expect(
        screen.getByText(/Essas categorias são excluídas dos gráficos/)
      ).toBeInTheDocument()
    })
  })

  it('renders currently excluded categories', async () => {
    mockFetchSuccess(mockSettingsData)
    render(<SettingsPage />)
    await waitFor(() => {
      expect(screen.getByText('Transferencia')).toBeInTheDocument()
      expect(screen.getByText('Investimento')).toBeInTheDocument()
    })
  })

  it('renders available (non-excluded) categories in the select', async () => {
    mockFetchSuccess(mockSettingsData)
    render(<SettingsPage />)
    await waitFor(() => {
      expect(screen.getByText('Selecionar categoria...')).toBeInTheDocument()
      // Available = all - excluded = Alimentacao, Transporte, Lazer
      expect(screen.getByRole('option', { name: 'Alimentacao' })).toBeInTheDocument()
      expect(screen.getByRole('option', { name: 'Transporte' })).toBeInTheDocument()
      expect(screen.getByRole('option', { name: 'Lazer' })).toBeInTheDocument()
    })
  })

  it('does not show excluded categories in the select options', async () => {
    mockFetchSuccess(mockSettingsData)
    render(<SettingsPage />)
    await waitFor(() => {
      expect(screen.getByText('Configurações')).toBeInTheDocument()
    })
    const selectOptions = screen.getAllByRole('option')
    // Transferencia and Investimento should not be in the dropdown options
    // (they appear as text elsewhere but not as <option> elements besides the placeholder)
    const selectOptionValues = selectOptions.filter(
      (o) => o.closest('select') !== null
    ).map((o) => o.textContent)
    expect(selectOptionValues).not.toContain('Transferencia')
    expect(selectOptionValues).not.toContain('Investimento')
  })

  it('shows empty state when no excluded categories', async () => {
    mockFetchSuccess({
      success: true,
      data: { excluded: [], all: ['Food', 'Transport'] },
    })
    render(<SettingsPage />)
    await waitFor(() => {
      expect(screen.getByText('Nenhuma categoria ignorada.')).toBeInTheDocument()
    })
  })

  it('calls POST when adding a category', async () => {
    mockFetchSuccess(mockSettingsData)
    render(<SettingsPage />)

    await waitFor(() => {
      expect(screen.getByText('Configurações')).toBeInTheDocument()
    })

    const select = screen.getByRole('combobox')
    fireEvent.change(select, { target: { value: 'Alimentacao' } })

    const addButton = screen.getByRole('button', { name: /Adicionar/ })
    fireEvent.click(addButton)

    await waitFor(() => {
      const calls = (global.fetch as ReturnType<typeof vi.fn>).mock.calls
      const postCall = calls.find(
        (c: unknown[]) => (c[1] as RequestInit)?.method === 'POST'
      )
      expect(postCall).toBeDefined()
      expect(JSON.parse((postCall![1] as RequestInit).body as string)).toEqual({
        category: 'Alimentacao',
      })
    })
  })

  it('calls DELETE when removing a category', async () => {
    mockFetchSuccess(mockSettingsData)
    render(<SettingsPage />)

    await waitFor(() => {
      expect(screen.getByText('Transferencia')).toBeInTheDocument()
    })

    // Click the remove button for Transferencia (the X button)
    const removeButtons = screen.getAllByTitle('Remover')
    fireEvent.click(removeButtons[0])

    await waitFor(() => {
      const calls = (global.fetch as ReturnType<typeof vi.fn>).mock.calls
      const deleteCall = calls.find(
        (c: unknown[]) => (c[1] as RequestInit)?.method === 'DELETE'
      )
      expect(deleteCall).toBeDefined()
    })
  })

  it('disables add button when no category is selected', async () => {
    mockFetchSuccess(mockSettingsData)
    render(<SettingsPage />)

    await waitFor(() => {
      expect(screen.getByText('Configurações')).toBeInTheDocument()
    })

    const addButton = screen.getByRole('button', { name: /Adicionar/ })
    expect(addButton).toBeDisabled()
  })
})
