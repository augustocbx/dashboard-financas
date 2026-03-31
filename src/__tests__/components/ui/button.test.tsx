import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { createRef } from 'react'
import { Button } from '@/components/ui/button'

describe('Button', () => {
  it('renders children', () => {
    render(<Button>Click me</Button>)
    expect(screen.getByRole('button', { name: 'Click me' })).toBeInTheDocument()
  })

  it('applies primary variant by default', () => {
    render(<Button>Btn</Button>)
    const btn = screen.getByRole('button')
    expect(btn.className).toContain('bg-primary')
  })

  it('applies secondary variant', () => {
    render(<Button variant="secondary">Btn</Button>)
    const btn = screen.getByRole('button')
    expect(btn.className).toContain('bg-muted')
  })

  it('applies ghost variant', () => {
    render(<Button variant="ghost">Btn</Button>)
    const btn = screen.getByRole('button')
    expect(btn.className).toContain('hover:bg-muted')
    expect(btn.className).not.toContain('bg-primary')
  })

  it('applies destructive variant', () => {
    render(<Button variant="destructive">Btn</Button>)
    const btn = screen.getByRole('button')
    expect(btn.className).toContain('bg-destructive')
  })

  it('applies sm size', () => {
    render(<Button size="sm">Btn</Button>)
    const btn = screen.getByRole('button')
    expect(btn.className).toContain('h-8')
    expect(btn.className).toContain('px-3')
  })

  it('applies md size by default', () => {
    render(<Button>Btn</Button>)
    const btn = screen.getByRole('button')
    expect(btn.className).toContain('h-10')
    expect(btn.className).toContain('px-4')
  })

  it('applies lg size', () => {
    render(<Button size="lg">Btn</Button>)
    const btn = screen.getByRole('button')
    expect(btn.className).toContain('h-12')
    expect(btn.className).toContain('px-6')
  })

  it('renders as disabled', () => {
    render(<Button disabled>Btn</Button>)
    const btn = screen.getByRole('button')
    expect(btn).toBeDisabled()
    expect(btn.className).toContain('disabled:opacity-50')
  })

  it('forwards ref', () => {
    const ref = createRef<HTMLButtonElement>()
    render(<Button ref={ref}>Btn</Button>)
    expect(ref.current).toBeInstanceOf(HTMLButtonElement)
  })

  it('merges custom className', () => {
    render(<Button className="my-custom">Btn</Button>)
    expect(screen.getByRole('button').className).toContain('my-custom')
  })

  it('handles click events', () => {
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Btn</Button>)
    fireEvent.click(screen.getByRole('button'))
    expect(onClick).toHaveBeenCalledOnce()
  })
})
