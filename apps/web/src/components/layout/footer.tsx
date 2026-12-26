import Link from 'next/link';
import { Logo } from '@/components/brand/logo';
import { Container } from '@/components/ui/container';
import { InstagramIcon, MessageIcon } from '@/components/ui/icons';
import { INSTAGRAM_URL, NAV_LINKS, SITE, whatsappUrl } from '@/lib/site';

const SERVICE_LINKS = [
  { label: 'خرید عمده', href: '/#wholesale' },
  { label: 'سفارش نمونه پارچه', href: '/#samples' },
  { label: 'کلکسیون پارچه', href: '/#collections' },
  { label: 'درباره لوما', href: '/#story' },
] as const;

function FooterHeading({ children }: { children: string }) {
  return (
    <h3 className="mb-4 flex items-center gap-3 text-base font-extrabold text-ivory">
      <span aria-hidden="true" className="inline-block h-px w-6 bg-gold" />
      {children}
    </h3>
  );
}

export function Footer() {
  const yearFa = new Intl.DateTimeFormat('fa-IR', { year: 'numeric' }).format(
    new Date(),
  );
  const waUrl = whatsappUrl();

  return (
    <footer className="bg-cypress text-ivory">
      <Container className="grid gap-12 py-14 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo variant="reversed" className="h-12" />
          <p className="mt-5 text-sm leading-7 text-ivory/75">
            لوما — تأمین استاندارد پارچه برای بازار ایران؛ فروش خرده و عمده،
            سفارش نمونه و استعلام قیمت، با مشخصات فنی شفاف.
          </p>
          <div className="mt-6 flex items-center gap-2">
            {INSTAGRAM_URL ? (
              <a
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noreferrer"
                aria-label="اینستاگرام لوما"
                title="اینستاگرام لوما"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-ivory/25 text-ivory/80 transition-colors hover:border-gold hover:text-ivory"
              >
                <InstagramIcon className="h-5 w-5" />
              </a>
            ) : (
              <span
                role="img"
                aria-label="اینستاگرام لوما — به‌زودی"
                title="لینک اینستاگرام در فاز راه‌اندازی فعال می‌شود"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-ivory/25 text-ivory/80"
              >
                <InstagramIcon className="h-5 w-5" />
              </span>
            )}
            {waUrl ? (
              <a
                href={waUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="گفت‌وگو در واتس‌اپ با فروش لوما"
                title="واتس‌اپ فروش لوما"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-ivory/25 text-ivory/80 transition-colors hover:border-gold hover:text-ivory"
              >
                <MessageIcon className="h-5 w-5" />
              </a>
            ) : (
              <span
                role="img"
                aria-label="واتس‌اپ فروش — به‌زودی"
                title="شماره واتس‌اپ فروش در فاز راه‌اندازی اعلام می‌شود"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-ivory/25 text-ivory/80"
              >
                <MessageIcon className="h-5 w-5" />
              </span>
            )}
          </div>
        </div>

        <nav aria-label="دسترسی سریع">
          <FooterHeading>دسترسی سریع</FooterHeading>
          <ul className="space-y-3 text-sm">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="text-ivory/75 transition-colors hover:text-ivory">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="خدمات">
          <FooterHeading>خدمات</FooterHeading>
          <ul className="space-y-3 text-sm">
            {SERVICE_LINKS.map((link) => (
              <li key={link.href + link.label}>
                <Link href={link.href} className="text-ivory/75 transition-colors hover:text-ivory">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <FooterHeading>تماس با فروش</FooterHeading>
          <p className="text-sm leading-7 text-ivory/75">
            اطلاعات تماس رسمی و ساعات پاسخ‌گویی در زمان راه‌اندازی فروشگاه
            درج می‌شود. تا آن زمان، این نسخه صرفاً یک پیش‌نمایش نمایشی است.
          </p>
          <p className="mt-4 font-latin text-sm tracking-[0.18em] text-ivory/60" dir="ltr">
            {SITE.descriptor}
          </p>
        </div>
      </Container>

      <div className="border-t border-ivory/15">
        <Container className="flex flex-wrap items-center justify-between gap-3 py-5 text-xs text-ivory/60">
          <span>© {yearFa} لوما — تمامی حقوق محفوظ است.</span>
          <span className="inline-flex items-center gap-2">
            <span aria-hidden="true" className="inline-block h-px w-8 bg-gold" />
            نسخه نمایشی — فازهای C تا E
          </span>
        </Container>
      </div>
    </footer>
  );
}
