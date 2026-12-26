'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { Container } from '@/components/ui/container';
import {
  CloseIcon,
  MenuIcon,
  SearchIcon,
  ShoppingBagIcon,
  UserIcon,
} from '@/components/ui/icons';
import { NAV_LINKS, SITE } from '@/lib/site';
import { cn } from '@/lib/cn';

const iconButtonClass =
  'relative inline-flex h-11 w-11 items-center justify-center rounded-lg text-cypress transition-colors hover:bg-white';

function SearchForm({ className }: { className?: string }) {
  return (
    <form role="search" action="/shop" method="get" className={cn('relative', className)}>
      <SearchIcon className="pointer-events-none absolute start-3 top-1/2 h-5 w-5 -translate-y-1/2 text-stone" />
      <input
        type="search"
        name="q"
        aria-label="جستجوی کالا"
        placeholder="جستجوی نام کالا یا کد کالا…"
        className="h-11 w-full rounded-[10px] border border-hairline bg-white pe-4 ps-10 text-sm text-charcoal placeholder:text-stone focus:border-gold focus:outline-none md:w-56 lg:w-64"
      />
    </form>
  );
}

export type HeaderCategoryLink = { label: string; href: string };

type HeaderProps = {
  /**
   * Approved logo lockup, rendered by a Server Component in the root layout
   * (it reads the SVG master from disk) and passed in as a slot.
   */
  logo?: ReactNode;
  cartCount?: number;
  isLoggedIn?: boolean;
  /** Active, menu-visible root categories from DB (admin-managed order). */
  categoryLinks?: HeaderCategoryLink[];
};

/** Global header — structure follows the approved LOOMA_Web_Header artboard. */
export function Header({ logo, cartCount = 0, isLoggedIn = false, categoryLinks = [] }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const navLinks = NAV_LINKS.flatMap((link) =>
    link.menuSlot === 'categories' ? categoryLinks : [link],
  );

  return (
    <header className="sticky top-0 z-40">
      {/* Top utility bar */}
      <div className="bg-cypress text-ivory">
        <Container className="flex h-10 items-center justify-between gap-4 text-xs">
          <span className="font-latin tracking-[0.18em] text-ivory/80" dir="ltr">
            {SITE.taglineEn.toUpperCase()}
          </span>
          <span className="hidden items-center gap-4 sm:flex">
            <span className="text-ivory/80">خرید عمده و خرده پارچه</span>
            <Link
              href="/#wholesale"
              className="font-bold text-ivory underline decoration-gold decoration-2 underline-offset-4 hover:text-white"
            >
              درخواست استعلام
            </Link>
          </span>
        </Container>
      </div>

      {/* Main bar */}
      <div className="border-b border-hairline bg-ivory/95 backdrop-blur">
        <Container className="flex h-20 items-center gap-6">
          <Link href="/" aria-label="لوما — صفحه اصلی" className="shrink-0">
            {logo ?? (
              <span className="inline-flex items-center gap-2 font-fa text-2xl font-black text-cypress">
                لوما
                <span className="font-latin text-sm font-bold tracking-[0.2em]">LOOMA</span>
              </span>
            )}
          </Link>

          <nav aria-label="ناوبری اصلی" className="hidden items-center gap-7 lg:flex">
            {navLinks.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className="text-[15px] font-bold text-charcoal underline decoration-transparent decoration-2 underline-offset-8 transition-colors hover:text-cypress hover:decoration-gold"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="ms-auto flex items-center gap-1 sm:gap-2">
            <SearchForm className="hidden md:block" />
            <Link
              href={isLoggedIn ? '/account' : '/login'}
              aria-label={isLoggedIn ? 'حساب کاربری' : 'ورود'}
              title={isLoggedIn ? 'حساب کاربری' : 'ورود'}
              className={iconButtonClass}
            >
              <UserIcon className="h-6 w-6" />
            </Link>
            <Link href="/cart" aria-label="سبد خرید" title="سبد خرید" className={iconButtonClass}>
              <ShoppingBagIcon className="h-6 w-6" />
              {cartCount > 0 && (
                <span className="absolute -end-0.5 -top-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1 font-mono text-[11px] font-bold text-cypress ltr-id">
                  {cartCount}
                </span>
              )}
            </Link>
            <button
              type="button"
              aria-label={menuOpen ? 'بستن منو' : 'باز کردن منو'}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
              className={cn(iconButtonClass, 'lg:hidden')}
            >
              {menuOpen ? (
                <CloseIcon className="h-6 w-6" />
              ) : (
                <MenuIcon className="h-6 w-6" />
              )}
            </button>
          </div>
        </Container>

        {/* Mobile navigation panel */}
        {menuOpen && (
          <nav
            aria-label="ناوبری موبایل"
            className="border-t border-hairline bg-ivory lg:hidden"
          >
            <Container className="flex flex-col gap-1 py-4">
              <SearchForm className="mb-3 md:hidden" />
              {navLinks.map((link) => (
                <Link
                  key={link.label}
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg px-3 py-3 font-bold text-charcoal transition-colors hover:bg-white hover:text-cypress"
                >
                  {link.label}
                </Link>
              ))}
            </Container>
          </nav>
        )}
      </div>
    </header>
  );
}
