import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Footer } from './footer';

describe('Footer', () => {
  it('renders quick links, services and the Persian copyright year', () => {
    render(<Footer />);
    expect(screen.getByText('دسترسی سریع')).toBeInTheDocument();
    expect(screen.getByText('قوانین خرید و ارسال')).toBeInTheDocument();
    expect(screen.getByText('تماس با ما')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'قوانین خرید و ارسال' })).toHaveAttribute('href', '/rules');
    expect(screen.getByText(/©/)).toBeInTheDocument();
    expect(screen.getAllByText(/لوما/).length).toBeGreaterThan(0);
  });
});
