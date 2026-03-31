import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { createRef } from 'react'
import { Select } from '@/components/ui/select'

const options = [
  { value: 'a', label: 'Option A' },
  { value: 'b', label: 'Option B' },
  { value: 'c', label: 'Option C' },
]

describe('Select', () => {
  it('renders all options', () => {
    render(<Select options={options} />)
    const selectEl = screen.getByRole('combobox')
    expect(selectEl).toBeInTheDocument()
    expect(screen.getByText('Option A')).toBeInTheDocument()
    expect(screen.getByText('Option B')).toBeInTheDocument()
    expect(screen.getByText('Option C')).toBeInTheDocument()
  })

  it('renders placeholder as first option', () => {
    render(<Select options={options} placeholder="Choose one" />)
    const allOptions = screen.getAllByRole('option')
    expect(allOptions[0]).toHaveTextContent('Choose one')
    expect(allOptions[0]).toHaveValue('')
    expect(allOptions).toHaveLength(4)
  })

  it('does not render placeholder option when not provided', () => {
    render(<Select options={options} />)
    const allOptions = screen.getAllByRole('option')
    expect(allOptions).toHaveLength(3)
  })

  it('calls onChange when value changes', () => {
    const onChange = vi.fn()
    render(<Select options={options} onChange={onChange} />)
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'b' } })
    expect(onChange).toHaveBeenCalledOnce()
  })

  it('forwards ref', () => {
    const ref = createRef<HTMLSelectElement>()
    render(<Select options={options} ref={ref} />)
    expect(ref.current).toBeInstanceOf(HTMLSelectElement)
  })

  it('merges custom className', () => {
    render(<Select options={options} className="w-48" />)
    expect(screen.getByRole('combobox').className).toContain('w-48')
  })

  it('applies default styling classes', () => {
    render(<Select options={options} />)
    const el = screen.getByRole('combobox')
    expect(el.className).toContain('h-10')
    expect(el.className).toContain('rounded-lg')
  })
})
