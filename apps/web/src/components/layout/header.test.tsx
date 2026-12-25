import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Header } from './header';

describe('Header', () => {
  it('renders the home logo link and primary navigation', () => {
    render(<Header />);
    expect(screen.getByLabelText('لوما — صفحه اصلی')).toBeInTheDocument();
    expect(screen.getAllByText('خرید عمده').length).toBeGreaterThan(0);
    expect(screen.getByText('خانه')).toBeInTheDocument();
  });

  it('toggles the mobile menu', () => {
    render(<Header />);
    const toggle = screen.getByRole('button', { name: 'باز کردن منو' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(toggle);

    expect(
      screen.getByRole('button', { name: 'بستن منو' }),
    ).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByLabelText('ناوبری موبایل')).toBeInTheDocument();
  });
});
