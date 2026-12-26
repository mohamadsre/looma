import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

/**
 * LOOMA database schema (PostgreSQL via Drizzle).
 * Money is ALWAYS integer Toman. Quantities are integers in the selling unit.
 * DEMO rows are explicitly flagged (isDemo) and never treated as real data.
 */

const id = () => uuid('id').primaryKey().defaultRandom();
const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp('updated_at', { withTimezone: true }).notNull().defaultNow();

/* ------------------------------------------------------------------ users */
export const users = pgTable('users', {
  id: id(),
  phone: text('phone').notNull().unique(),
  email: text('email').unique(),
  name: text('name').notNull(),
  passwordHash: text('password_hash'),
  role: text('role').notNull().default('customer'), // customer|wholesale|sales|admin|super_admin
  status: text('status').notNull().default('active'), // active|disabled
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const sessions = pgTable('sessions', {
  id: id(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  tokenHash: text('token_hash').notNull().unique(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  createdAt: createdAt(),
});

/* -------------------------------------------------------------- customers */
export const customers = pgTable('customers', {
  id: id(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
  // retail|professional|wholesale|manufacturer|organization
  type: text('type').notNull().default('retail'),
  // none|pending|approved|rejected|needs_info
  wholesaleStatus: text('wholesale_status').notNull().default('none'),
  businessName: text('business_name'),
  contactPerson: text('contact_person'), // مسئول خرید / تماس کسب‌وکار
  nationalId: text('national_id'),
  activityType: text('activity_type'),
  city: text('city'),
  productInterests: text('product_interests'), // زمینه محصولات موردنیاز
  approxMonthlyVolume: text('approx_monthly_volume'), // حجم خرید تقریبی (متن آزاد)
  businessDescription: text('business_description'),
  salesRepId: uuid('sales_rep_id').references(() => users.id, { onDelete: 'set null' }),
  // Level-3 representative terms (admin-managed; NULL = not configured/unlimited)
  creditLimitToman: integer('credit_limit_toman'),
  monthlyQuotaToman: integer('monthly_quota_toman'),
  creditTermsFa: text('credit_terms_fa'),
  notes: text('notes'),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

/** Customer favorites (علاقه‌مندی‌ها) — one table, all customer types. */
export const wishlistItems = pgTable(
  'wishlist_items',
  {
    id: id(),
    customerId: uuid('customer_id').notNull().references(() => customers.id, { onDelete: 'cascade' }),
    productId: uuid('product_id').notNull().references(() => products.id, { onDelete: 'cascade' }),
    variantId: uuid('variant_id').references(() => productVariants.id, { onDelete: 'cascade' }),
    createdAt: createdAt(),
  },
  (t) => [
    unique('wishlist_items_unique_uq').on(t.customerId, t.productId, t.variantId),
    index('wishlist_items_customer_idx').on(t.customerId),
  ],
);

export const addresses = pgTable('addresses', {
  id: id(),
  customerId: uuid('customer_id').notNull().references(() => customers.id, { onDelete: 'cascade' }),
  title: text('title'),
  province: text('province').notNull(),
  city: text('city').notNull(),
  postalCode: text('postal_code'),
  line: text('line').notNull(),
  phone: text('phone'),
  isDefault: boolean('is_default').notNull().default(false),
  createdAt: createdAt(),
});

/* -------------------------------------------------------------- suppliers */
export const suppliers = pgTable('suppliers', {
  id: id(),
  name: text('name').notNull(),
  contactName: text('contact_name'),
  phone: text('phone'),
  email: text('email'),
  paymentTerms: text('payment_terms'),
  leadTimeDays: integer('lead_time_days'),
  reliabilityNotes: text('reliability_notes'),
  isDemo: boolean('is_demo').notNull().default(false),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

/* ------------------------------------------------------------- categories */
export const categories = pgTable('categories', {
  id: id(),
  parentId: uuid('parent_id'),
  slug: text('slug').notNull().unique(),
  nameFa: text('name_fa').notNull(),
  nameEn: text('name_en'),
  descriptionFa: text('description_fa'),
  sortOrder: integer('sort_order').notNull().default(0),
  isActive: boolean('is_active').notNull().default(true),
  seoTitleFa: text('seo_title_fa'),
  seoDescFa: text('seo_desc_fa'),
  // Admin-managed storefront presentation (Phase 2-B-1, additive):
  // optional banner image by URL + alt text; main-menu visibility toggle.
  imageUrl: text('image_url'),
  imageAltFa: text('image_alt_fa'),
  showInMenu: boolean('show_in_menu').notNull().default(true),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

/* --------------------------------------------------------------- products */
export const products = pgTable(
  'products',
  {
    id: id(),
    sku: text('sku').notNull().unique(),
    slug: text('slug').notNull().unique(),
    nameFa: text('name_fa').notNull(),
    nameEn: text('name_en'),
    categoryId: uuid('category_id').references(() => categories.id, { onDelete: 'set null' }),
    supplierId: uuid('supplier_id').references(() => suppliers.id, { onDelete: 'set null' }),
    brandName: text('brand_name'), // برند/تولیدکننده (فقط مقدار تأییدشده)
    // منشأ تأمین شفاف: looma_exclusive|direct_producer|official_rep|wholesaler|custom_order
    // NULL = ثبت نشده؛ بج «تولید اختصاصی LOOMA» فقط برای looma_exclusive نمایش داده می‌شود.
    supplySourceType: text('supply_source_type'),
    // Textile attributes — nullable on purpose: unverified stays NULL.
    composition: text('composition'),
    widthCm: integer('width_cm'),
    gsm: integer('gsm'),
    weightGrams: integer('weight_grams'),
    weaveType: text('weave_type'),
    colorFa: text('color_fa'),
    colorCode: text('color_code'),
    pattern: text('pattern'),
    texture: text('texture'),
    applicationFa: text('application_fa'),
    originCountry: text('origin_country'), // verified values only
    moq: integer('moq').notNull().default(1),
    sellingUnits: jsonb('selling_units').notNull().default(['meter']), // meter|roll|piece|sample
    sampleAvailable: boolean('sample_available').notNull().default(false),
    // Margin floor: prices below this are blocked in admin (tiers + customer prices)
    minSalePriceToman: integer('min_sale_price_toman'),
    careInstructionsFa: text('care_instructions_fa'),
    techSpecs: jsonb('tech_specs'),
    // MVP finalization: description, size (قواره), season, order step, wholesale toggle.
    descriptionFa: text('description_fa'),
    sizeFa: text('size_fa'),
    seasonFa: text('season_fa'),
    orderStep: integer('order_step').notNull().default(1),
    wholesaleEnabled: boolean('wholesale_enabled').notNull().default(true),
    status: text('status').notNull().default('active'), // active|draft|archived
    isFeatured: boolean('is_featured').notNull().default(false),
    isDemo: boolean('is_demo').notNull().default(false),
    // Per-product digital catalog (Phase I): enabled/template + last catalog-affecting change.
    catalogEnabled: boolean('catalog_enabled').notNull().default(true),
    catalogTemplate: text('catalog_template').notNull().default('classic'),
    catalogUpdatedAt: timestamp('catalog_updated_at', { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index('products_category_status_idx').on(t.categoryId, t.status),
    index('products_status_idx').on(t.status),
    index('products_supply_source_idx').on(t.supplySourceType),
  ],
);

export const productVariants = pgTable(
  'product_variants',
  {
    id: id(),
    productId: uuid('product_id').notNull().references(() => products.id, { onDelete: 'cascade' }),
    skuSuffix: text('sku_suffix').notNull().default(''),
    nameFa: text('name_fa').notNull(),
    colorCode: text('color_code'),
    isActive: boolean('is_active').notNull().default(true),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (t) => [unique('product_variants_product_suffix_uq').on(t.productId, t.skuSuffix)],
);

export const productMedia = pgTable(
  'product_media',
  {
    id: id(),
    productId: uuid('product_id').notNull().references(() => products.id, { onDelete: 'cascade' }),
    kind: text('kind').notNull().default('image'), // image|macro|video
    variantId: uuid('variant_id').references(() => productVariants.id, { onDelete: 'set null' }), // NULL = shared product media
    isCatalogHero: boolean('is_catalog_hero').notNull().default(false), // catalog cover image for its variant scope
    url: text('url').notNull(),
    altFa: text('alt_fa'),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (t) => [index('product_media_product_idx').on(t.productId)],
);

/* ---------------------------------------------------------------- pricing */
export const priceTiers = pgTable(
  'price_tiers',
  {
    id: id(),
    productId: uuid('product_id').notNull().references(() => products.id, { onDelete: 'cascade' }),
    audience: text('audience').notNull(), // retail|wholesale
    unit: text('unit').notNull(), // meter|roll|piece|sample
    minQty: integer('min_qty').notNull().default(1),
    priceToman: integer('price_toman').notNull(),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (t) => [
    unique('price_tiers_unique_uq').on(t.productId, t.audience, t.unit, t.minQty),
    index('price_tiers_product_idx').on(t.productId),
  ],
);

/** Authorized per-customer prices (wholesale accounts) — checked before tiers. */
export const customerPrices = pgTable(
  'customer_prices',
  {
    id: id(),
    customerId: uuid('customer_id').notNull().references(() => customers.id, { onDelete: 'cascade' }),
    productId: uuid('product_id').notNull().references(() => products.id, { onDelete: 'cascade' }),
    unit: text('unit').notNull(),
    priceToman: integer('price_toman').notNull(),
    createdAt: createdAt(),
  },
  (t) => [unique('customer_prices_unique_uq').on(t.customerId, t.productId, t.unit)],
);

/* ------------------------------------------- suppliers / lots / inventory */
export const supplierOffers = pgTable(
  'supplier_offers',
  {
    id: id(),
    productId: uuid('product_id').notNull().references(() => products.id, { onDelete: 'cascade' }),
    supplierId: uuid('supplier_id').notNull().references(() => suppliers.id, { onDelete: 'cascade' }),
    source: text('source').notNull().default('supplier'), // supplier|made_to_order|custom|consignment
    purchasePriceToman: integer('purchase_price_toman'),
    reportedAvailableQty: integer('reported_available_qty'), // supplier-REPORTED, never on-hand
    minPurchaseQty: integer('min_purchase_qty').notNull().default(1),
    leadTimeDays: integer('lead_time_days'),
    lastVerifiedAt: timestamp('last_verified_at', { withTimezone: true }),
    // pending|verified|rejected — only verified+fresh offers count as sellable
    verificationStatus: text('verification_status').notNull().default('pending'),
    notes: text('notes'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index('supplier_offers_product_idx').on(t.productId)],
);

export const lots = pgTable(
  'lots',
  {
    id: id(),
    productId: uuid('product_id').notNull().references(() => products.id, { onDelete: 'cascade' }),
    supplierId: uuid('supplier_id').references(() => suppliers.id, { onDelete: 'set null' }),
    lotNo: text('lot_no').notNull(),
    receivedQty: integer('received_qty').notNull().default(0),
    purchaseUnitCostToman: integer('purchase_unit_cost_toman'),
    qcStatus: text('qc_status').notNull().default('pending'), // pending|passed|failed
    locationFa: text('location_fa'), // محل نگهداری (انبار مرکزی، …)
    receivedAt: timestamp('received_at', { withTimezone: true }),
    notes: text('notes'),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex('lots_product_lotno_uq').on(t.productId, t.lotNo)],
);

export const inventory = pgTable(
  'inventory',
  {
    id: id(),
    productId: uuid('product_id').notNull().references(() => products.id, { onDelete: 'cascade' }),
    lotId: uuid('lot_id').references(() => lots.id, { onDelete: 'set null' }),
    // physical|consignment = real on-hand; supplier|made_to_order|custom rows
    // exist for traceability with onHandQty 0 — never shown as stock.
    source: text('source').notNull().default('physical'),
    onHandQty: integer('on_hand_qty').notNull().default(0),
    reservedQty: integer('reserved_qty').notNull().default(0),
    updatedAt: updatedAt(),
  },
  (t) => [index('inventory_product_idx').on(t.productId)],
);

export const inventoryMovements = pgTable(
  'inventory_movements',
  {
    id: id(),
    inventoryId: uuid('inventory_id').references(() => inventory.id, { onDelete: 'set null' }),
    productId: uuid('product_id').notNull().references(() => products.id, { onDelete: 'cascade' }),
    lotId: uuid('lot_id').references(() => lots.id, { onDelete: 'set null' }),
    type: text('type').notNull(), // receive|qc_pass|qc_fail|reserve|release|ship_out|adjust|order_return
    qtyDelta: integer('qty_delta').notNull(),
    balanceAfter: integer('balance_after'),
    referenceType: text('reference_type'),
    referenceId: uuid('reference_id'),
    note: text('note'),
    createdBy: uuid('created_by').references(() => users.id, { onDelete: 'set null' }),
    createdAt: createdAt(),
  },
  (t) => [index('inventory_movements_product_idx').on(t.productId)],
);

/* ---------------------------------------------------------- cart / orders */
export const carts = pgTable('carts', {
  id: id(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }),
  customerId: uuid('customer_id').references(() => customers.id, { onDelete: 'cascade' }),
  guestToken: text('guest_token').unique(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const cartItems = pgTable(
  'cart_items',
  {
    id: id(),
    cartId: uuid('cart_id').notNull().references(() => carts.id, { onDelete: 'cascade' }),
    productId: uuid('product_id').notNull().references(() => products.id, { onDelete: 'cascade' }),
    variantId: uuid('variant_id').references(() => productVariants.id, { onDelete: 'set null' }),
    unit: text('unit').notNull(),
    qty: integer('qty').notNull().default(1),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index('cart_items_cart_idx').on(t.cartId)],
);

export const orders = pgTable(
  'orders',
  {
    id: id(),
    customerId: uuid('customer_id').notNull().references(() => customers.id, { onDelete: 'restrict' }),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
    status: text('status').notNull().default('pending_payment'),
    hasSupplierItems: boolean('has_supplier_items').notNull().default(false),
    subtotalToman: integer('subtotal_toman').notNull().default(0),
    discountToman: integer('discount_toman').notNull().default(0),
    /** Normalized code applied to this order (attribution/reporting). */
    discountCode: text('discount_code'),
    shippingToman: integer('shipping_toman').notNull().default(0),
    totalToman: integer('total_toman').notNull().default(0),
    paymentStatus: text('payment_status').notNull().default('unpaid'), // unpaid|pending|paid|failed|refunded
    shippingMethod: text('shipping_method'),
    trackingCode: text('tracking_code'),
    carrierFa: text('carrier_fa'),
    shippedAt: timestamp('shipped_at', { withTimezone: true }),
    deliveredAt: timestamp('delivered_at', { withTimezone: true }),
    addressSnapshot: jsonb('address_snapshot'),
    customerNote: text('customer_note'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index('orders_customer_status_idx').on(t.customerId, t.status)],
);

export const orderItems = pgTable(
  'order_items',
  {
    id: id(),
    orderId: uuid('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }),
    productId: uuid('product_id').notNull().references(() => products.id, { onDelete: 'restrict' }),
    variantId: uuid('variant_id').references(() => productVariants.id, { onDelete: 'set null' }),
    lotId: uuid('lot_id').references(() => lots.id, { onDelete: 'set null' }),
    skuSnapshot: text('sku_snapshot').notNull(),
    nameFaSnapshot: text('name_fa_snapshot').notNull(),
    unit: text('unit').notNull(),
    qty: integer('qty').notNull(),
    unitPriceToman: integer('unit_price_toman').notNull(),
    lineTotalToman: integer('line_total_toman').notNull(),
    purchaseCostToman: integer('purchase_cost_toman'), // per-unit cost at allocation (profit)
    tierMinQty: integer('tier_min_qty'), // applied wholesale tier minimum (null = customer-specific price)
    supplierId: uuid('supplier_id').references(() => suppliers.id, { onDelete: 'set null' }), // snapshot for per-supplier profit
    supplySource: text('supply_source').notNull().default('physical'),
    verificationStatus: text('verification_status').notNull().default('not_required'), // not_required|pending|verified|rejected
    createdAt: createdAt(),
  },
  (t) => [index('order_items_order_idx').on(t.orderId)],
);

export const payments = pgTable(
  'payments',
  {
    id: id(),
    orderId: uuid('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }),
    provider: text('provider').notNull().default('disabled'), // zarinpal|zibal|manual|disabled
    providerRef: text('provider_ref'),
    amountToman: integer('amount_toman').notNull(),
    status: text('status').notNull().default('disabled'), // disabled|pending|paid|failed|refunded
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index('payments_order_idx').on(t.orderId)],
);

/* ------------------------------------------------------ quotations / misc */
export const quotations = pgTable('quotations', {
  id: id(),
  customerId: uuid('customer_id').notNull().references(() => customers.id, { onDelete: 'cascade' }),
  status: text('status').notNull().default('requested'), // requested|priced|accepted|rejected|converted
  totalToman: integer('total_toman'),
  notes: text('notes'),
  convertedOrderId: uuid('converted_order_id').references(() => orders.id, { onDelete: 'set null' }),
  createdByRep: uuid('created_by_rep').references(() => users.id, { onDelete: 'set null' }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const quotationItems = pgTable('quotation_items', {
  id: id(),
  quotationId: uuid('quotation_id').notNull().references(() => quotations.id, { onDelete: 'cascade' }),
  productId: uuid('product_id').notNull().references(() => products.id, { onDelete: 'cascade' }),
  unit: text('unit').notNull(),
  qty: integer('qty').notNull(),
  unitPriceToman: integer('unit_price_toman'),
  note: text('note'),
});

export const discounts = pgTable('discounts', {
  id: id(),
  /** Stored normalized UPPERCASE; uniqueness is effectively case-insensitive. */
  code: text('code').notNull().unique(),
  /** percent | fixed (Phase 2-B-2; legacy rows are percent). */
  kind: text('kind').notNull().default('percent'),
  percent: integer('percent').notNull(),
  /** Fixed amount in Toman when kind='fixed' (capped at subtotal on use). */
  amountToman: integer('amount_toman'),
  audience: text('audience'), // null = all | retail | wholesale
  activeFrom: timestamp('active_from', { withTimezone: true }),
  activeUntil: timestamp('active_until', { withTimezone: true }),
  /** Minimum subtotal (Toman) required to redeem; server-enforced. */
  minSubtotalToman: integer('min_subtotal_toman'),
  /** Global redemption cap; null = unlimited. Enforced under row lock. */
  maxUses: integer('max_uses'),
  /** Lifetime successful redemptions (incremented inside the order tx). */
  usedCount: integer('used_count').notNull().default(0),
  /** Per-customer cap (counted from orders.discount_code); null = unlimited. */
  maxUsesPerCustomer: integer('max_uses_per_customer'),
  /** Internal admin note — never shown to customers. */
  noteFa: text('note_fa'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const expenses = pgTable('expenses', {
  id: id(),
  title: text('title').notNull(),
  category: text('category'),
  amountToman: integer('amount_toman').notNull(),
  spentAt: date('spent_at').notNull(),
  note: text('note'),
  createdBy: uuid('created_by').references(() => users.id, { onDelete: 'set null' }),
  createdAt: createdAt(),
});

export const customerFollowups = pgTable('customer_followups', {
  id: id(),
  customerId: uuid('customer_id').notNull().references(() => customers.id, { onDelete: 'cascade' }),
  authorId: uuid('author_id').references(() => users.id, { onDelete: 'set null' }),
  note: text('note').notNull(),
  followUpAt: timestamp('follow_up_at', { withTimezone: true }),
  createdAt: createdAt(),
});

export const articles = pgTable('articles', {
  id: id(),
  slug: text('slug').notNull().unique(),
  titleFa: text('title_fa').notNull(),
  excerptFa: text('excerpt_fa'),
  bodyFa: text('body_fa').notNull(),
  status: text('status').notNull().default('draft'), // draft|published
  audience: text('audience').notNull().default('all'), // all|b2c|b2b — content path (consumer/business)
  isDemo: boolean('is_demo').notNull().default(false),
  publishedAt: timestamp('published_at', { withTimezone: true }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const newsletterSubscriptions = pgTable('newsletter_subscriptions', {
  id: id(),
  email: text('email').notNull().unique(),
  createdAt: createdAt(),
});

export const auditLogs = pgTable(
  'audit_logs',
  {
    id: id(),
    actorUserId: uuid('actor_user_id').references(() => users.id, { onDelete: 'set null' }),
    action: text('action').notNull(),
    entityType: text('entity_type'),
    entityId: uuid('entity_id'),
    meta: jsonb('meta'),
    createdAt: createdAt(),
  },
  (t) => [index('audit_logs_created_idx').on(t.createdAt)],
);

/* ------------------------------------------- idempotency + rate limiting */
/**
 * Claim-first idempotency for sensitive operations (order/payment creation).
 * A row is inserted (status='processing') BEFORE the operation runs; the
 * unique (actor, operation, key) constraint guarantees a single owner even
 * under concurrent duplicate submissions. On completion the row records the
 * created resource so retries recover the original result instead of
 * duplicating it. DB-level guarantee: works across server instances.
 */
export const idempotencyKeys = pgTable(
  'idempotency_keys',
  {
    id: id(),
    actorUserId: uuid('actor_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    operation: text('operation').notNull(), // e.g. 'order.create'
    idempotencyKey: text('idempotency_key').notNull(),
    requestHash: text('request_hash').notNull(),
    status: text('status').notNull().default('processing'), // processing|completed|failed
    resourceId: uuid('resource_id'), // created order id (order.create)
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex('idempotency_keys_actor_op_key_uq').on(t.actorUserId, t.operation, t.idempotencyKey),
    index('idempotency_keys_updated_idx').on(t.updatedAt),
  ],
);

/**
 * DB-backed fixed-window rate limiting. The bucket key embeds the window
 * bucket (`<action>:<identifier>:<bucket>`), so counters are shared by all
 * server instances against the same PostgreSQL — no Redis required.
 * Expired rows are pruned opportunistically by the limiter itself.
 */
export const rateLimits = pgTable(
  'rate_limits',
  {
    bucketKey: text('bucket_key').primaryKey(),
    windowStart: timestamp('window_start', { withTimezone: true }).notNull(),
    count: integer('count').notNull().default(0),
    updatedAt: updatedAt(),
  },
  (t) => [index('rate_limits_window_idx').on(t.windowStart)],
);
