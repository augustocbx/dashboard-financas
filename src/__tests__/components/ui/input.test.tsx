import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { createRef } from 'react'
import { Input } from '@/components/ui/input'

describe('Input', () => {
  it('renders an input element', () => {
    render(<Input data-testid="input" />)
    expect(screen.getByTestId('input')).toBeInTheDocument()
    expect(screen.getByTestId('input').tagName).toBe('INPUT')
  })

  it('applies default styling classes', () => {
    render(<Input data-testid="input" />)
    const el = screen.getByTestId('input')
    expect(el.className).toContain('h-10')
    expect(el.className).toContain('rounded-lg')
    expect(el.className).toContain('border')
  })

  it('merges custom className', () => {
    render(<Input className="w-40" data-testid="input" />)
    expect(screen.getByTestId('input').className).toContain('w-40')
  })

  it('forwards ref', () => {
    const ref = createRef<HTMLInputElement>()
    render(<Input ref={ref} />)
    expect(ref.current).toBeInstanceOf(HTMLInputElement)
  })

  it('passes through HTML attributes', () => {
    render(<Input type="date" placeholder="Pick date" data-testid="input" />)
    const el = screen.getByTestId('input')
    expect(el).toHaveAttribute('type', 'date')
    expect(el).toHaveAttribute('placeholder', 'Pick date')
  })

  it('handles onChange events', () => {
    const onChange = vi.fn()
    render(<Input onChange={onChange} data-testid="input" />)
    fireEvent.change(screen.getByTestId('input'), { target: { value: 'hello' } })
    expect(onChange).toHaveBeenCalledOnce()
  })

  it('supports disabled state', () => {
    render(<Input disabled data-testid="input" />)
    expect(screen.getByTestId('input')).toBeDisabled()
  })
})
