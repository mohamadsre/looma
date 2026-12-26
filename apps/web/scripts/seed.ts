import { sql } from 'drizzle-orm';
import type { Db } from '../src/db/client';
import {
  addresses,
  articles,
  auditLogs,
  cartItems,
  carts,
  categories,
  customerFollowups,
  customerPrices,
  customers,
  discounts,
  expenses,
  inventory,
  inventoryMovements,
  lots,
  newsletterSubscriptions,
  orderItems,
  orders,
  payments,
  priceTiers,
  productMedia,
  products,
  productVariants,
  quotationItems,
  quotations,
  sessions,
  supplierOffers,
  suppliers,
  users,
  wishlistItems,
} from '../src/db/schema';
import { hashPassword } from '../src/lib/password';

/**
 * DEMO seed (local development only).
 * Every record created here is demonstration data: products/suppliers are
 * flagged isDemo=true and labelled «نمایشی» in the UI. Never run against a
 * production database without LOOMA_SEED_FORCE=1 (guard in db-setup).
 */

const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

// Fixed demo identities
const ADMIN = uid(1);
const SALES = uid(2);
const DEMO_CUSTOMER_USER = uid(3);
const DEMO_WHOLESALE_USER = uid(4);
const DEMO_CUSTOMER = uid(101);
const DEMO_WHOLESALE_CUSTOMER = uid(102);
const DEMO_PROFESSIONAL_USER = uid(5);
const DEMO_WHOLESALE_APPROVED_USER = uid(6);
const DEMO_PROFESSIONAL_CUSTOMER = uid(103);
const DEMO_WHOLESALE_APPROVED_CUSTOMER = uid(104);
const DEMO_REP_USER = uid(7);
const DEMO_REP_CUSTOMER = uid(105);
const SUP1 = uid(201);
const SUP2 = uid(202);

async function wipe(db: Db) {
  const tables = [
    auditLogs, customerFollowups, payments, orderItems, orders, cartItems, carts,
    wishlistItems, quotationItems, quotations, inventoryMovements, inventory, lots, supplierOffers,
    customerPrices, priceTiers, productMedia, productVariants, products, categories,
    articles, newsletterSubscriptions, expenses, discounts, addresses, sessions,
    customers, suppliers, users,
  ];
  for (const t of tables) await db.delete(t);
  // reset identity sequences if any (pglite/pg both fine with delete; keep simple)
  await db.execute(sql`SELECT 1`);
}

export async function seed(db: Db) {
  if (process.env.NODE_ENV === 'production' && process.env.LOOMA_SEED_FORCE !== '1') {
    throw new Error('Seed refused in production (set LOOMA_SEED_FORCE=1 to override).');
  }
  await wipe(db);

  const adminPassword = process.env.LOOMA_SEED_ADMIN_PASSWORD ?? (process.env.NODE_ENV === 'production'
    ? (() => { throw new Error('[seed] LOOMA_SEED_ADMIN_PASSWORD is required in production — refusing to seed with a default password.'); })()
    : 'admin123');
  await db.insert(users).values([
    { id: ADMIN, phone: '09120000001', email: 'admin@looma.local', name: 'مدیر سیستم (دمو)', passwordHash: await hashPassword(adminPassword), role: 'super_admin' },
    { id: SALES, phone: '09120000002', email: 'sales@looma.local', name: 'نماینده فروش (دمو)', passwordHash: await hashPassword('sales123'), role: 'sales' },
    { id: DEMO_CUSTOMER_USER, phone: '09120000003', email: 'customer@looma.local', name: 'مشتری نمونه (دمو)', passwordHash: await hashPassword('demo1234'), role: 'customer' },
    { id: DEMO_WHOLESALE_USER, phone: '09120000004', email: 'wholesale@looma.local', name: 'خریدار عمده نمونه (دمو)', passwordHash: await hashPassword('demo1234'), role: 'wholesale' },
    { id: DEMO_PROFESSIONAL_USER, phone: '09120000005', email: 'pro@looma.local', name: 'خیاط نمونه (دمو)', passwordHash: await hashPassword('demo1234'), role: 'customer' },
    { id: DEMO_WHOLESALE_APPROVED_USER, phone: '09120000006', email: 'wholesale-approved@looma.local', name: 'فروشگاه عمده نمونه (دمو)', passwordHash: await hashPassword('demo1234'), role: 'wholesale' },
    { id: DEMO_REP_USER, phone: '09120000007', email: 'rep@looma.local', name: 'نماینده فروش نمونه (دمو)', passwordHash: await hashPassword('demo1234'), role: 'wholesale' },
  ]);

  await db.insert(customers).values([
    { id: DEMO_CUSTOMER, userId: DEMO_CUSTOMER_USER, type: 'retail', city: 'تهران' },
    {
      id: DEMO_WHOLESALE_CUSTOMER, userId: DEMO_WHOLESALE_USER, type: 'wholesale',
      wholesaleStatus: 'pending', businessName: 'تولیدی پوشاک نمونه (دمو)', nationalId: '14000000000',
      activityType: 'پوشاک', city: 'اصفهان', salesRepId: SALES,
    },
    {
      id: DEMO_PROFESSIONAL_CUSTOMER, userId: DEMO_PROFESSIONAL_USER, type: 'professional',
      businessName: 'مزون نمونه (دمو)', contactPerson: 'مسئول نمونه', activityType: 'مزون', city: 'تهران',
      productInterests: 'پارچه مبلی و پوشاک (نمایشی)',
    },
    {
      id: DEMO_WHOLESALE_APPROVED_CUSTOMER, userId: DEMO_WHOLESALE_APPROVED_USER, type: 'wholesale',
      wholesaleStatus: 'approved', businessName: 'فروشگاه پارچه نمونه (دمو)', contactPerson: 'مدیر خرید نمونه',
      activityType: 'فروش پارچه', city: 'مشهد', salesRepId: SALES,
    },
    {
      id: DEMO_REP_CUSTOMER, userId: DEMO_REP_USER, type: 'representative',
      wholesaleStatus: 'approved', businessName: 'نمایندگی فروش نمونه (دمو)', contactPerson: 'مدیر نمایندگی نمونه',
      activityType: 'نمایندگی فروش پارچه', city: 'تهران', salesRepId: SALES,
      creditLimitToman: 50000000, monthlyQuotaToman: null,
      creditTermsFa: 'تسویه پس از تحویل کالا (نمایشی).',
    },
  ]);

  await db.insert(addresses).values([
    { customerId: DEMO_CUSTOMER, title: 'خانه', province: 'تهران', city: 'تهران', postalCode: '1234567890', line: 'نشانی نمونه نمایشی', phone: '09120000003', isDefault: true },
    { customerId: DEMO_REP_CUSTOMER, title: 'دفتر نمایندگی', province: 'تهران', city: 'تهران', postalCode: '1234567890', line: 'نشانی نمایندگی نمونه نمایشی', phone: '09120000007', isDefault: true },
    { customerId: DEMO_WHOLESALE_APPROVED_CUSTOMER, title: 'فروشگاه', province: 'خراسان رضوی', city: 'مشهد', postalCode: '1234567890', line: 'نشانی فروشگاه نمونه نمایشی', phone: '09120000006', isDefault: true },
  ]);

  await db.insert(suppliers).values([
    { id: SUP1, name: 'بافندگی نمونه یک (دمو)', contactName: 'تماس نمونه', phone: '03100000000', paymentTerms: 'نقدی (دمو)', leadTimeDays: 3, reliabilityNotes: 'تأمین‌کننده نمایشی برای توسعه', isDemo: true },
    { id: SUP2, name: 'بازرگانی نمونه دو (دمو)', contactName: 'تماس نمونه', phone: '02100000000', paymentTerms: 'اعتباری (دمو)', leadTimeDays: 10, reliabilityNotes: 'تأمین‌کننده نمایشی برای توسعه', isDemo: true },
  ]);

  const parentCats = [
    { id: uid(300), slug: 'scarf-shawl', nameFa: 'شال و روسری', nameEn: 'Scarves & Shawls', sortOrder: 0,
      seoTitleFa: 'خرید شال و روسری | لوما', seoDescFa: 'خرید شال و روسری با قیمت خرده و عمده شفاف؛ شال، روسری، پارچه خام روسری و محصولات مرتبط با مشخصات فنی کامل.' },
    { id: uid(301), slug: 'upholstery', nameFa: 'پارچه مبلی', nameEn: 'Upholstery Fabrics', isActive: false, sortOrder: 1 },
    { id: uid(302), slug: 'apparel', nameFa: 'پارچه پوشاک', nameEn: 'Apparel Fabrics', isActive: false, sortOrder: 2 },
    { id: uid(303), slug: 'curtain-decor', nameFa: 'پرده و دکوراسیون', nameEn: 'Curtain & Decor', isActive: false, sortOrder: 3 },
  ];
  await db.insert(categories).values(parentCats.map((c) => ({ ...c, parentId: null })));
  await db.insert(categories).values([
    { id: uid(311), parentId: uid(301), slug: 'upholstery-fabric', nameFa: 'پارچه مبلمان', sortOrder: 1, isActive: false },
    { id: uid(312), parentId: uid(302), slug: 'apparel-linen', nameFa: 'لینن پوشاک', sortOrder: 1, isActive: false },
    { id: uid(313), parentId: uid(302), slug: 'apparel-cotton', nameFa: 'کتانی پوشاک', sortOrder: 2, isActive: false },
    { id: uid(314), parentId: uid(303), slug: 'curtain-sheer', nameFa: 'حریر پرده', sortOrder: 1, isActive: false },
    { id: uid(315), parentId: uid(303), slug: 'decor-velvet', nameFa: 'مخمل دکوراتیو', sortOrder: 2, isActive: false },
    { id: uid(316), parentId: uid(300), slug: 'jacquard-scarf', nameFa: 'روسری ژاکارد', sortOrder: 5, isActive: false },
    { id: uid(317), parentId: uid(300), slug: 'patterned-scarf', nameFa: 'روسری طرح‌دار', sortOrder: 6, isActive: false },
    { id: uid(318), parentId: uid(300), slug: 'plain-scarf', nameFa: 'روسری ساده', sortOrder: 7, isActive: false },
    { id: uid(319), parentId: uid(300), slug: 'shawl', nameFa: 'شال', sortOrder: 1 },
    { id: uid(320), parentId: uid(300), slug: 'jacquard-shawl', nameFa: 'شال ژاکارد', sortOrder: 8, isActive: false },
    { id: uid(321), parentId: uid(303), slug: 'curtain-tulle', nameFa: 'تور پرده', sortOrder: 3, isActive: false },
    { id: uid(322), parentId: uid(303), slug: 'curtain-jacquard', nameFa: 'ژاکارد پرده‌ای', sortOrder: 4, isActive: false },
    { id: uid(323), parentId: uid(303), slug: 'curtain-satin', nameFa: 'ساتن پرده‌ای', sortOrder: 5, isActive: false },
    { id: uid(324), parentId: uid(303), slug: 'curtain-heavy', nameFa: 'پارچه ضخیم پرده', sortOrder: 6, isActive: false },
    { id: uid(325), parentId: uid(303), slug: 'decor-fabric', nameFa: 'پارچه دکوراتیو', sortOrder: 7, isActive: false },
    // MVP tree (Phase 2): شال و روسری ← شال، روسری، پارچه خام روسری، سایر محصولات مرتبط
    { id: uid(326), parentId: uid(300), slug: 'raw-scarf-fabric', nameFa: 'پارچه خام روسری', sortOrder: 3 },
    { id: uid(327), parentId: uid(300), slug: 'related-products', nameFa: 'سایر محصولات مرتبط', sortOrder: 4 },
    { id: uid(328), parentId: uid(300), slug: 'scarf', nameFa: 'روسری', sortOrder: 2 },
  ]);

  type P = typeof products.$inferInsert;
  const demoProducts: P[] = [
    {
      id: uid(401), sku: 'LM-UP-1001', supplySourceType: 'wholesaler', slug: 'demo-upholstery-weave', nameFa: 'پارچه مبلی بافت درشت — نمایشی', nameEn: 'Demo Upholstery Weave',
      categoryId: uid(326), supplierId: SUP1, composition: 'پلی‌استر ۷۰٪ / پنبه ۳۰٪', widthCm: 140, gsm: 420, weightGrams: 588,
      weaveType: 'بافت ساده', colorFa: 'کرم', colorCode: '#E8DFC8', pattern: 'ساده', texture: 'زبر متوسط', applicationFa: 'مبلمان خانگی',
      originCountry: null, moq: 1, sellingUnits: ['meter', 'roll', 'sample'], sampleAvailable: true, descriptionFa: 'پارچه مبلی بافت درشت؛ فروش متری و طاقه‌ای (نمایشی).',
      careInstructionsFa: 'خشکشویی ملایم؛ اتوکشی با حرارت کم.', status: 'active', isFeatured: true, isDemo: true,
    },
    {
      id: uid(402), sku: 'LM-UP-1002', supplySourceType: 'wholesaler', slug: 'demo-velvet-upholstery', nameFa: 'مخمل مبلی — نمایشی', nameEn: 'Demo Velvet',
      categoryId: uid(326), supplierId: SUP1, composition: 'ویسکوز ۱۰۰٪', widthCm: 140, gsm: 380,
      weaveType: 'مخمل', colorFa: 'زیتونی', colorCode: '#6B6F4E', pattern: 'ساده', texture: 'مخملی', applicationFa: 'مبلمان و کوسن',
      originCountry: null, moq: 1, sellingUnits: ['meter', 'roll', 'sample'], sampleAvailable: true,
      careInstructionsFa: 'فقط خشکشویی.', status: 'active', isFeatured: true, isDemo: true,
    },
    {
      id: uid(403), sku: 'LM-AP-2001', supplySourceType: 'wholesaler', slug: 'demo-linen-apparel', nameFa: 'لینن پوشاک تابستانه — نمایشی', nameEn: 'Demo Linen',
      categoryId: uid(326), supplierId: SUP2, composition: 'لینن ۸۵٪ / پنبه ۱۵٪', widthCm: 145, gsm: 180,
      weaveType: 'بافت ساده', colorFa: 'سفید خاکی', colorCode: '#EFE6D4', pattern: 'ساده', texture: 'نرم', applicationFa: 'پیراهن و مانتو',
      originCountry: null, moq: 5, orderStep: 5, sellingUnits: ['meter', 'roll', 'sample'], sampleAvailable: true,
      careInstructionsFa: 'شستشو با آب سرد.', status: 'active', isFeatured: false, isDemo: true,
    },
    {
      id: uid(404), sku: 'LM-AP-2002', supplySourceType: 'wholesaler', slug: 'demo-cotton-apparel', nameFa: 'کتانی پوشاک — نمایشی', nameEn: 'Demo Cotton',
      categoryId: uid(326), supplierId: SUP1, composition: 'پنبه ۱۰۰٪', widthCm: 150, gsm: 160,
      weaveType: 'بافت ساده', colorFa: 'آبی روشن', colorCode: '#A8C3CF', pattern: 'ساده', texture: 'صاف', applicationFa: 'پوشاک',
      originCountry: null, moq: 1, sellingUnits: ['meter', 'roll', 'sample'], sampleAvailable: true,
      careInstructionsFa: 'شستشو در ۳۰ درجه.', status: 'active', isFeatured: true, isDemo: true,
    },
    {
      id: uid(405), sku: 'LM-CD-3001', supplySourceType: 'custom_order', slug: 'demo-sheer-curtain', nameFa: 'حریر پرده — نمایشی', nameEn: 'Demo Sheer',
      categoryId: uid(326), supplierId: SUP2, composition: 'پلی‌استر ۱۰۰٪', widthCm: null, gsm: null,
      weaveType: 'حریر', colorFa: 'سفید', colorCode: '#F7F3EA', pattern: 'ساده', texture: 'شفاف', applicationFa: 'پرده حریر',
      originCountry: null, moq: 10, sellingUnits: ['meter', 'roll'], sampleAvailable: false,
      careInstructionsFa: null, status: 'active', isFeatured: false, isDemo: true,
    },
    {
      id: uid(406), sku: 'LM-CD-3002', supplySourceType: 'wholesaler', slug: 'demo-decor-velvet', nameFa: 'مخمل دکوراتیو — نمایشی', nameEn: 'Demo Decor Velvet',
      categoryId: uid(326), supplierId: SUP2, composition: 'مخمل پلی‌استر', widthCm: 140, gsm: 350,
      weaveType: 'مخمل', colorFa: 'سرمه‌ای', colorCode: '#22344A', pattern: 'ساده', texture: 'مخملی', applicationFa: 'پرده ضخیم',
      originCountry: null, moq: 1, sellingUnits: ['meter', 'roll'], sampleAvailable: false,
      careInstructionsFa: null, status: 'active', isFeatured: false, isDemo: true,
    },
    {
      id: uid(407), sku: 'LM-UP-1003', supplySourceType: 'direct_producer', slug: 'demo-faux-leather', nameFa: 'چرم مصنوعی مبلی — نمایشی', nameEn: 'Demo Faux Leather',
      categoryId: uid(326), supplierId: SUP1, composition: 'PU / پلی‌استر', widthCm: 140, gsm: 600,
      weaveType: 'چرم مصنوعی', colorFa: 'قهوه‌ای', colorCode: '#7A5230', pattern: 'ساده', texture: 'چرم', applicationFa: 'مبلمان اداری',
      originCountry: null, moq: 1, sellingUnits: ['piece', 'roll'], sampleAvailable: false,
      careInstructionsFa: 'فقط دستمال مرطوب.', status: 'active', isFeatured: false, isDemo: true,
    },
    {
      id: uid(409), sku: 'LM-SC-4001', supplySourceType: 'looma_exclusive', slug: 'demo-jacquard-scarf', nameFa: 'روسری ژاکارد تولید اختصاصی — نمایشی', nameEn: 'Demo Jacquard Scarf (LOOMA Exclusive)',
      categoryId: uid(328), supplierId: null, brandName: 'LOOMA', composition: 'پلی‌استر ۱۰۰٪ (نمایشی)', widthCm: 90, gsm: 85,
      weaveType: 'ژاکارد', colorFa: 'سرمه‌ای طلایی', colorCode: '#22344A', pattern: 'ژاکارد', texture: 'نرم', applicationFa: 'روسری',
      originCountry: null, moq: 1, sellingUnits: ['piece', 'sample'], sampleAvailable: true, sizeFa: 'قواره ۹۰×۹۰ سانتی‌متر', seasonFa: 'چهارفصل', descriptionFa: 'روسری ژاکارد تولید اختصاصی لوما با بافت متراکم و ایستایی خوب؛ مناسب استفاده روزمره و مهمانی (نمایشی).',
      careInstructionsFa: 'شستشو با دست و آب سرد (نمایشی).', status: 'active', isFeatured: true, isDemo: true, minSalePriceToman: 300000,
    },
    {
      id: uid(410), sku: 'LM-SC-4002', supplySourceType: 'looma_exclusive', slug: 'demo-patterned-scarf', nameFa: 'روسری طرح‌دار تولید اختصاصی — نمایشی', nameEn: 'Demo Patterned Scarf (LOOMA Exclusive)',
      categoryId: uid(328), supplierId: null, brandName: 'LOOMA', composition: 'ویسکوز ۱۰۰٪ (نمایشی)', widthCm: 90, gsm: 95,
      weaveType: 'بافت ساده', colorFa: 'کرم طرح‌دار', colorCode: '#EFE6D4', pattern: 'طرح‌دار', texture: 'نرم', applicationFa: 'روسری',
      originCountry: null, moq: 1, sellingUnits: ['piece', 'sample'], sampleAvailable: true, sizeFa: 'قواره ۹۰×۹۰ سانتی‌متر', seasonFa: 'بهار و پاییز', descriptionFa: 'روسری طرح‌دار سبک با چاپ ثابت؛ مناسب فصل‌های ملایم (نمایشی).',
      careInstructionsFa: 'شستشو با دست و آب سرد (نمایشی).', status: 'active', isFeatured: true, isDemo: true,
    },
    {
      id: uid(411), sku: 'LM-SC-4003', supplySourceType: 'direct_producer', slug: 'demo-plain-shawl', nameFa: 'شال ساده — نمایشی', nameEn: 'Demo Plain Shawl',
      categoryId: uid(319), supplierId: SUP2, composition: 'پلی‌استر ۱۰۰٪ (نمایشی)', widthCm: 75, gsm: 70,
      weaveType: 'بافت ساده', colorFa: 'مشکی', colorCode: '#1A1D1C', pattern: 'ساده', texture: 'سبک', applicationFa: 'شال',
      originCountry: null, moq: 6, sellingUnits: ['piece'], sampleAvailable: false, sizeFa: '۷۵×۲۰۰ سانتی‌متر', seasonFa: 'تابستان', descriptionFa: 'شال ساده و سبک برای استفاده تابستانی (نمایشی).',
      careInstructionsFa: 'شستشو با ماشین در دمای پایین (نمایشی).', status: 'active', isFeatured: false, isDemo: true,
    },
    {
      id: uid(412), sku: 'LM-SC-4004', supplySourceType: 'looma_exclusive', slug: 'demo-jacquard-shawl', nameFa: 'شال ژاکارد تولید اختصاصی — نمایشی', nameEn: 'Demo Jacquard Shawl (LOOMA Exclusive)',
      categoryId: uid(319), supplierId: null, brandName: 'LOOMA', composition: 'پلی‌استر ۸۵٪ / ویسکوز ۱۵٪ (نمایشی)', widthCm: 75, gsm: 110,
      weaveType: 'ژاکارد', colorFa: 'زیتونی', colorCode: '#6B6F4E', pattern: 'ژاکارد', texture: 'لطیف', applicationFa: 'شال',
      originCountry: null, moq: 1, sellingUnits: ['piece', 'sample'], sampleAvailable: true, sizeFa: '۷۵×۲۰۰ سانتی‌متر', seasonFa: 'پاییز و زمستان', descriptionFa: 'شال ژاکارد گرم با بافت برجسته (نمایشی).',
      careInstructionsFa: 'خشکشویی ملایم (نمایشی).', status: 'active', isFeatured: true, isDemo: true,
    },
    {
      id: uid(413), sku: 'LM-SC-4005', supplySourceType: 'official_rep', slug: 'demo-plain-scarf', nameFa: 'روسری ساده — نمایشی', nameEn: 'Demo Plain Scarf',
      categoryId: uid(328), supplierId: SUP1, composition: 'نخی ۱۰۰٪ (نمایشی)', widthCm: 90, gsm: 80,
      weaveType: 'بافت ساده', colorFa: 'سفید', colorCode: '#F7F3EA', pattern: 'ساده', texture: 'نرم', applicationFa: 'روسری',
      originCountry: null, moq: 12, sellingUnits: ['piece'], sampleAvailable: false, sizeFa: 'قواره ۹۰×۹۰ سانتی‌متر', seasonFa: 'تابستان', descriptionFa: 'روسری ساده نخی مناسب هوای گرم (نمایشی).',
      careInstructionsFa: 'شستشو با آب سرد (نمایشی).', status: 'active', isFeatured: false, isDemo: true,
    },
    {
      id: uid(408), sku: 'LM-AP-2003', supplySourceType: 'direct_producer', slug: 'demo-mohair-apparel', nameFa: 'پشم موهر پوشاک — نمایشی', nameEn: 'Demo Mohair',
      categoryId: uid(326), supplierId: SUP2, composition: 'موهِر ۷۰٪ / پشم ۳۰٪', widthCm: 145, gsm: 220,
      weaveType: 'بافت ساده', colorFa: 'خاکستری', colorCode: '#9AA0A0', pattern: 'ساده', texture: 'ل نرم', applicationFa: 'پالتو و کت',
      originCountry: null, moq: 1, sellingUnits: ['meter', 'sample'], sampleAvailable: true,
      careInstructionsFa: 'خشکشویی تخصصی.', status: 'active', isFeatured: true, isDemo: true,
    },
  ];
  await db.insert(products).values(demoProducts);

  await db.insert(productVariants).values([
    { id: uid(501), productId: uid(401), skuSuffix: '-CRM', nameFa: 'کرم استخوانی', colorCode: '#E8DFC8', sortOrder: 1 },
    { id: uid(502), productId: uid(401), skuSuffix: '-ZTN', nameFa: 'زیتونی', colorCode: '#6B6F4E', sortOrder: 2 },
    { id: uid(503), productId: uid(409), skuSuffix: '-BLK', nameFa: 'مشکی', colorCode: '#232323', sortOrder: 1 },
    { id: uid(504), productId: uid(409), skuSuffix: '-CRM', nameFa: 'کرم استخوانی', colorCode: '#E8DFC8', sortOrder: 2 },
  ]);

  const weaveImg = '/brand/pattern/LOOMA_Pattern_Weave_Full_v1.0.svg';
  const tileImg = '/brand/pattern/LOOMA_Pattern_Weave_Tile_v1.0.svg';
  const goldImg = '/brand/pattern/LOOMA_Pattern_Weave_GoldOnCypress_v1.0.svg';
  const mediaRows: (typeof productMedia.$inferInsert)[] = [];
  demoProducts.forEach((p, i) => {
    mediaRows.push(
      { productId: p.id as string, kind: 'image', url: [weaveImg, goldImg, tileImg][i % 3], altFa: 'الگوی گرافیکی برند — عکس واقعی محصول نیست (نمایشی)', sortOrder: 1 },
      { productId: p.id as string, kind: 'macro', url: tileImg, altFa: 'پیش‌نمایش گرافیکی بافت — ماکرو واقعی نیست (نمایشی)', sortOrder: 2 },
    );
  });
  // Variant-scoped demo media: olive colorway of 401 has its own image.
  mediaRows.push({
    productId: uid(401), variantId: uid(502), kind: 'image', url: goldImg,
    altFa: 'رنگ زیتونی — الگوی گرافیکی برند (نمایشی)', sortOrder: 3,
  });
  await db.insert(productMedia).values(mediaRows);

  // Prices (Toman): retail meter tiers + wholesale roll tiers + sample prices
  const tiers: (typeof priceTiers.$inferInsert)[] = [];
  const addTiers = (productId: string, rows: [string, string, number, number][]) => {
    for (const [audience, unit, minQty, priceToman] of rows)
      tiers.push({ productId, audience, unit, minQty, priceToman });
  };
  addTiers(uid(401), [['retail', 'meter', 1, 450000], ['retail', 'meter', 50, 420000], ['retail', 'roll', 1, 19800000], ['retail', 'sample', 1, 85000], ['wholesale', 'roll', 1, 18500000], ['wholesale', 'roll', 5, 17200000], ['wholesale', 'meter', 100, 395000]]);
  addTiers(uid(402), [['retail', 'meter', 1, 620000], ['retail', 'roll', 1, 27300000], ['retail', 'sample', 1, 95000], ['wholesale', 'roll', 1, 25500000], ['wholesale', 'roll', 5, 23800000]]);
  addTiers(uid(403), [['retail', 'meter', 1, 380000], ['retail', 'roll', 1, 21700000], ['retail', 'sample', 1, 70000], ['wholesale', 'roll', 1, 19800000], ['wholesale', 'meter', 100, 340000]]);
  addTiers(uid(404), [['retail', 'meter', 1, 260000], ['retail', 'meter', 50, 242000], ['retail', 'roll', 1, 14500000], ['retail', 'sample', 1, 60000], ['wholesale', 'roll', 1, 13200000], ['wholesale', 'roll', 10, 12400000]]);
  addTiers(uid(405), [['retail', 'meter', 1, 145000], ['retail', 'roll', 1, 7250000], ['wholesale', 'roll', 1, 6600000], ['wholesale', 'meter', 200, 118000]]);
  addTiers(uid(406), [['retail', 'meter', 1, 540000], ['retail', 'roll', 1, 23760000], ['wholesale', 'roll', 1, 22100000]]);
  addTiers(uid(407), [['retail', 'piece', 1, 890000], ['retail', 'roll', 1, 8900000], ['wholesale', 'roll', 1, 8100000], ['wholesale', 'piece', 20, 790000]]);
  addTiers(uid(408), [['retail', 'meter', 1, 1250000], ['retail', 'sample', 1, 120000], ['wholesale', 'meter', 50, 1080000]]);
  // Professional (خیاط/مزون) audiences — DEMO prices, between retail and wholesale
  addTiers(uid(401), [['professional', 'meter', 1, 430000], ['professional', 'roll', 1, 19000000]]);
  addTiers(uid(402), [['professional', 'meter', 1, 590000], ['professional', 'roll', 1, 26200000]]);
  addTiers(uid(403), [['professional', 'meter', 1, 360000], ['professional', 'roll', 1, 20800000]]);
  addTiers(uid(404), [['professional', 'meter', 1, 248000], ['professional', 'roll', 1, 13900000]]);
  addTiers(uid(405), [['professional', 'meter', 1, 138000]]);
  addTiers(uid(406), [['professional', 'meter', 1, 515000], ['professional', 'roll', 1, 22700000]]);
  addTiers(uid(407), [['professional', 'piece', 1, 845000], ['professional', 'roll', 1, 8450000]]);
  addTiers(uid(408), [['professional', 'meter', 1, 1180000]]);
  addTiers(uid(409), [['retail', 'piece', 1, 485000], ['retail', 'sample', 1, 65000], ['professional', 'piece', 1, 455000], ['professional', 'piece', 24, 425000], ['wholesale', 'piece', 24, 395000], ['wholesale', 'piece', 100, 365000]]);
  addTiers(uid(410), [['retail', 'piece', 1, 425000], ['retail', 'sample', 1, 60000], ['professional', 'piece', 1, 399000], ['wholesale', 'piece', 24, 345000], ['wholesale', 'piece', 100, 318000]]);
  addTiers(uid(411), [['retail', 'piece', 6, 215000], ['professional', 'piece', 6, 198000], ['wholesale', 'piece', 50, 172000], ['wholesale', 'piece', 200, 158000]]);
  addTiers(uid(412), [['retail', 'piece', 1, 545000], ['retail', 'sample', 1, 70000], ['professional', 'piece', 1, 515000], ['wholesale', 'piece', 24, 465000], ['wholesale', 'piece', 100, 430000]]);
  addTiers(uid(413), [['retail', 'piece', 12, 185000], ['professional', 'piece', 12, 172000], ['wholesale', 'piece', 100, 148000]]);
  await db.insert(priceTiers).values(tiers);

  // Supplier offers (reported availability — never on-hand)
  await db.insert(supplierOffers).values([
    { productId: uid(401), supplierId: SUP1, source: 'supplier', purchasePriceToman: 310000, reportedAvailableQty: 500, minPurchaseQty: 50, leadTimeDays: 3, lastVerifiedAt: new Date(), verificationStatus: 'verified' },
    { productId: uid(403), supplierId: SUP2, source: 'supplier', purchasePriceToman: 265000, reportedAvailableQty: 300, minPurchaseQty: 60, leadTimeDays: 7, lastVerifiedAt: new Date() },
    { productId: uid(405), supplierId: SUP2, source: 'made_to_order', purchasePriceToman: 98000, reportedAvailableQty: null, minPurchaseQty: 100, leadTimeDays: 14, lastVerifiedAt: new Date() },
    { productId: uid(411), supplierId: SUP2, source: 'supplier', purchasePriceToman: 145000, reportedAvailableQty: 400, minPurchaseQty: 50, leadTimeDays: 5, lastVerifiedAt: new Date() },
    { productId: uid(413), supplierId: SUP1, source: 'supplier', purchasePriceToman: 128000, reportedAvailableQty: 600, minPurchaseQty: 100, leadTimeDays: 4, lastVerifiedAt: new Date() },
  ]);

  // Lots + inventory (physical stock only after QC pass)
  const lotRows = [
    { id: uid(601), productId: uid(401), supplierId: SUP1, lotNo: 'L-1404-01', receivedQty: 300, purchaseUnitCostToman: 310000, qcStatus: 'passed' },
    { id: uid(602), productId: uid(402), supplierId: SUP1, lotNo: 'L-1404-02', receivedQty: 120, purchaseUnitCostToman: 430000, qcStatus: 'passed' },
    { id: uid(603), productId: uid(404), supplierId: SUP1, lotNo: 'L-1404-03', receivedQty: 200, purchaseUnitCostToman: 175000, qcStatus: 'pending' },
    { id: uid(604), productId: uid(404), supplierId: SUP1, lotNo: 'L-1404-04', receivedQty: 80, purchaseUnitCostToman: 175000, qcStatus: 'passed' },
    { id: uid(605), productId: uid(407), supplierId: SUP1, lotNo: 'L-1404-05', receivedQty: 15, purchaseUnitCostToman: 540000, qcStatus: 'passed' },
    { id: uid(606), productId: uid(408), supplierId: SUP2, lotNo: 'L-1404-06', receivedQty: 3, purchaseUnitCostToman: 860000, qcStatus: 'passed' },
    { id: uid(607), productId: uid(409), supplierId: null, lotNo: 'L-SC-01', receivedQty: 120, purchaseUnitCostToman: 300000, qcStatus: 'passed' },
    { id: uid(608), productId: uid(410), supplierId: null, lotNo: 'L-SC-02', receivedQty: 80, purchaseUnitCostToman: 265000, qcStatus: 'passed' },
    { id: uid(609), productId: uid(412), supplierId: null, lotNo: 'L-SC-03', receivedQty: 60, purchaseUnitCostToman: 340000, qcStatus: 'passed' },
  ];
  await db.insert(lots).values(lotRows.map((l) => ({ ...l, receivedAt: new Date(), locationFa: 'انبار مرکزی (نمایشی)' })));

  const invRows = lotRows.filter((l) => l.qcStatus === 'passed').map((l, i) => ({
    id: uid(700 + i), productId: l.productId, lotId: l.id, source: 'physical' as const,
    onHandQty: l.receivedQty, reservedQty: 0,
  }));
  await db.insert(inventory).values(invRows);

  const inventoryIdByLot = new Map(invRows.map((r) => [r.lotId as string, r.id as string]));
  const movements: (typeof inventoryMovements.$inferInsert)[] = [];
  for (const l of lotRows) {
    const inventoryId = inventoryIdByLot.get(l.id) ?? null;
    movements.push({ inventoryId, productId: l.productId, lotId: l.id, type: 'receive', qtyDelta: l.receivedQty, balanceAfter: inventoryId ? l.receivedQty : null, referenceType: 'lot', referenceId: l.id, note: 'دریافت اولیه (دمو)' });
    if (l.qcStatus === 'passed') {
      movements.push({ inventoryId, productId: l.productId, lotId: l.id, type: 'qc_pass', qtyDelta: 0, balanceAfter: l.receivedQty, referenceType: 'lot', referenceId: l.id, note: 'عبور از کنترل کیفیت (دمو)' });
    }
  }
  await db.insert(inventoryMovements).values(movements);

  await db.insert(articles).values([
    {
      slug: 'fabric-selection-guide-demo', titleFa: 'راهنمای انتخاب پارچه مبلی (نمایشی)', audience: 'b2c',
      excerptFa: 'نسخه نمایشی برای توسعه — محتوای آموزشی واقعی در فاز محتوا.',
      bodyFa: 'این متن نمایشی است و برای توسعه قالب وبلاگ لوما نوشته شده است. محتوای آموزشی واقعی توسط تیم محتوا در پنل مدیریت منتشر می‌شود.',
      status: 'published', isDemo: true, publishedAt: new Date(),
    },
    {
      slug: 'wholesale-buying-guide-demo', titleFa: 'راهنمای خرید عمده پارچه و روسری (نمایشی)', audience: 'b2b',
      excerptFa: 'نسخه نمایشی برای توسعه — راهنمای خرید عمده برای مغازه‌داران و تولیدی‌ها.',
      bodyFa: 'این متن نمایشی مسیر تجاری (B2B) مجله لوما است: حداقل خرید، پلکان‌های قیمت همکاری، شرایط تسویه نمایندگان و نحوه ثبت استعلام عمده. محتوای واقعی توسط تیم فروش در پنل مدیریت منتشر می‌شود.',
      status: 'published', isDemo: true, publishedAt: new Date(),
    },
  ]);

  console.log('[seed] demo data inserted (users, categories, products, pricing, suppliers, lots, inventory, article).');
  console.log('[seed] demo logins: admin 09120000001 / <LOOMA_SEED_ADMIN_PASSWORD> · retail 09120000003/demo1234 · wholesale(pending) 09120000004/demo1234');
}
