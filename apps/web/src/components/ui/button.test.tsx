import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Button } from './button';

describe('Button', () => {
  it('renders an anchor when href is provided', () => {
    render(<Button href="/#wholesale">خرید عمده</Button>);
    const link = screen.getByRole('link', { name: 'خرید عمده' });
    expect(link).toHaveAttribute('href', '/#wholesale');
  });

  it('renders a button and fires onClick', () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>ثبت</Button>);
    fireEvent.click(screen.getByRole('button', { name: 'ثبت' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('outlineLight stays transparent for dark surfaces (no white bg conflict)', () => {
    render(<Button variant="outlineLight">خرید عمده</Button>);
    const btn = screen.getByRole('button', { name: 'خرید عمده' });
    expect(btn.className).toContain('bg-transparent');
    expect(btn.className).not.toContain('bg-white');
  });

  it('respects the disabled state', () => {
    render(<Button disabled>غیرفعال</Button>);
    expect(screen.getByRole('button', { name: 'غیرفعال' })).toBeDisabled();
  });
});
