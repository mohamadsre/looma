import { desc } from 'drizzle-orm';
import { getDb } from '@/db/client';
import { articles } from '@/db/schema';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Heading, Text } from '@/components/ui/typography';
import { formatDateFa } from '@/lib/format';
import { setArticleAudienceAction, setArticleStatusAction } from '../actions';

export const dynamic = 'force-dynamic';

const inputClass =
  'h-10 rounded-lg border border-hairline bg-white px-3 text-sm text-charcoal focus:border-gold focus:outline-none';

const AUDIENCE_OPTIONS = [
  { value: 'all', label: 'هر دو مخاطب' },
  { value: 'b2c', label: 'مصرف‌کننده' },
  { value: 'b2b', label: 'کسب‌وکار و عمده' },
] as const;

/**
 * Magazine management: content path (consumer/business audience) and
 * publish state per article. Body editing lives in the CMS phase; here
 * the team controls reach and visibility of existing posts.
 */
export default async function AdminArticlesPage() {
  const db = await getDb();
  const rows = await db.select().from(articles).orderBy(desc(articles.createdAt));

  return (
    <div className="space-y-6">
      <div>
        <Heading as="h2">مجله و مقالات</Heading>
        <Text tone="muted" className="mt-2 max-w-2xl text-sm leading-7">
          مخاطب هر مقاله مسیر محتوایی آن را مشخص می‌کند: مصرف‌کننده (B2C)، کسب‌وکار و عمده (B2B) یا هر دو. مقالات
          «هر دو» در هر دو فیلتر وبلاگ نمایش داده می‌شوند.
        </Text>
      </div>

      {rows.length === 0 ? (
        <p className="rounded-xl border border-dashed border-hairline bg-white p-8 text-center text-stone">
          هنوز مقاله‌ای ثبت نشده است.
        </p>
      ) : (
        <ul className="divide-y divide-hairline overflow-hidden rounded-xl border border-hairline bg-white">
          {rows.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 font-extrabold text-charcoal">
                  {a.titleFa}
                  {a.isDemo && <Badge tone="demo">نمایشی</Badge>}
                  <Badge tone={a.status === 'published' ? 'success' : 'neutral'}>
                    {a.status === 'published' ? 'منتشر شده' : 'پیش‌نویس'}
                  </Badge>
                </p>
                <p className="mt-1 text-xs text-stone">
                  <span dir="ltr" className="font-mono">/blog/{a.slug}</span>
                  {a.publishedAt && <> · انتشار: {formatDateFa(a.publishedAt)}</>}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <form action={setArticleAudienceAction} className="flex items-center gap-2">
                  <input type="hidden" name="articleId" value={a.id} />
                  <label htmlFor={`aud-${a.id}`} className="text-xs font-bold text-stone">مخاطب</label>
                  <select id={`aud-${a.id}`} name="audience" defaultValue={a.audience} className={inputClass}>
                    {AUDIENCE_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                  <Button type="submit" size="sm" variant="outline">ثبت مخاطب</Button>
                </form>
                <form action={setArticleStatusAction} className="flex items-center gap-2">
                  <input type="hidden" name="articleId" value={a.id} />
                  <label htmlFor={`st-${a.id}`} className="text-xs font-bold text-stone">وضعیت</label>
                  <select id={`st-${a.id}`} name="status" defaultValue={a.status} className={inputClass}>
                    <option value="draft">پیش‌نویس</option>
                    <option value="published">منتشر شده</option>
                  </select>
                  <Button type="submit" size="sm" variant="outline">ثبت وضعیت</Button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
