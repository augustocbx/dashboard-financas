import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Card, CardHeader, CardTitle, CardValue } from '@/components/ui/card'

describe('Card', () => {
  it('renders children', () => {
    render(<Card>Card content</Card>)
    expect(screen.getByText('Card content')).toBeInTheDocument()
  })

  it('applies default classes', () => {
    render(<Card data-testid="card">content</Card>)
    const el = screen.getByTestId('card')
    expect(el.className).toContain('rounded-xl')
    expect(el.className).toContain('shadow-sm')
  })

  it('merges custom className', () => {
    render(<Card className="custom-class" data-testid="card">content</Card>)
    const el = screen.getByTestId('card')
    expect(el.className).toContain('custom-class')
  })

  it('passes through additional HTML attributes', () => {
    render(<Card data-testid="card" id="my-card">content</Card>)
    expect(screen.getByTestId('card')).toHaveAttribute('id', 'my-card')
  })
})

describe('CardHeader', () => {
  it('renders children', () => {
    render(<CardHeader>Header text</CardHeader>)
    expect(screen.getByText('Header text')).toBeInTheDocument()
  })

  it('applies default mb-4 class', () => {
    render(<CardHeader data-testid="header">text</CardHeader>)
    expect(screen.getByTestId('header').className).toContain('mb-4')
  })

  it('merges custom className', () => {
    render(<CardHeader className="extra" data-testid="header">text</CardHeader>)
    expect(screen.getByTestId('header').className).toContain('extra')
  })
})

describe('CardTitle', () => {
  it('renders as h3', () => {
    render(<CardTitle>Title</CardTitle>)
    const el = screen.getByText('Title')
    expect(el.tagName).toBe('H3')
  })

  it('applies default classes', () => {
    render(<CardTitle>Title</CardTitle>)
    const el = screen.getByText('Title')
    expect(el.className).toContain('text-sm')
    expect(el.className).toContain('font-medium')
  })

  it('merges custom className', () => {
    render(<CardTitle className="text-lg">Title</CardTitle>)
    const el = screen.getByText('Title')
    expect(el.className).toContain('text-lg')
  })
})

describe('CardValue', () => {
  it('renders children', () => {
    render(<CardValue>R$ 1.000,00</CardValue>)
    expect(screen.getByText('R$ 1.000,00')).toBeInTheDocument()
  })

  it('applies default classes', () => {
    render(<CardValue data-testid="val">value</CardValue>)
    const el = screen.getByTestId('val')
    expect(el.className).toContain('text-2xl')
    expect(el.className).toContain('font-bold')
  })

  it('merges custom className', () => {
    render(<CardValue className="text-primary" data-testid="val">value</CardValue>)
    expect(screen.getByTestId('val').className).toContain('text-primary')
  })
})
