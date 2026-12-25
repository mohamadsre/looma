import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Footer } from './footer';

describe('Footer', () => {
  it('renders quick links, services and the Persian copyright year', () => {
    render(<Footer />);
    expect(screen.getByText('دسترسی سریع')).toBeInTheDocument();
    expect(screen.getByText('سفارش نمونه پارچه')).toBeInTheDocument();
    expect(screen.getByText(/©/)).toBeInTheDocument();
    expect(screen.getAllByText(/لوما/).length).toBeGreaterThan(0);
  });
});
