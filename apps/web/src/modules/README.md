# LOOMA modules (modular monolith)

Phase B establishes the module boundaries; each module is implemented in its
scheduled phase (see `docs/PHASE3_AUDIT_AND_IMPLEMENTATION_PLAN.md` §5).

| Module       | Responsibility                                   | Phase |
|--------------|--------------------------------------------------|-------|
| `catalog`    | Products, categories, search, filters, PDP model | C/D   |
| `inventory`  | Lots, QC, on-hand quantities, availability rules | G     |
| `suppliers`  | Supplier records, offers, verification queue     | G     |
| `pricing`    | Retail/wholesale rules, tiers, discounts (Toman) | D/F/H |
| `orders`     | Cart/checkout lifecycle, order status machine    | E/F   |
| `customers`  | Retail/wholesale accounts, addresses, RBAC roles | E/F   |
| `wholesale`  | Business onboarding, quotations, proforma        | F     |
| `admin`      | Dashboard, import, audit log, settings           | H/I   |

Hard rules across all modules:

- Money is **integer Toman** everywhere. No floats, no Rial in the UI.
- Supplier-reported availability is **never** displayed as physical stock.
- Unverified technical specs stay `null` and render as unavailable — never guessed.
- Demonstration data is always labelled `نمایشی` (DEMO) and never presented
  as real products, stock, prices or reviews.
- Payment and SMS go through provider-independent interfaces; both stay
  `disabled` until real contracts/credentials exist.
