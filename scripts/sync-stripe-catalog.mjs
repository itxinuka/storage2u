/**
 * Create new Storage2U catalog products & monthly CAD prices in Stripe.
 *
 * Dry run (default):
 *   node --env-file=.env.local scripts/sync-stripe-catalog.mjs
 *
 * Apply in the account for STRIPE_SECRET_KEY (use a test key first):
 *   node --env-file=.env.local scripts/sync-stripe-catalog.mjs --apply
 *
 * Rules:
 *   - Never edit an existing Price amount. Create a new Price instead.
 *   - Move lookup_key onto the new Price so new checkouts use it.
 *   - Leave old Prices active so existing subscriptions keep their amount.
 *   - Do not archive retired catalogue items; existing customers may still have them.
 */

import Stripe from "stripe"

const CATALOG = [
  { id: "backpack", name: "Backpack", unitAmount: 500 },
  { id: "large_box", name: "Large box", unitAmount: 2000 },
  { id: "carry_on", name: "Carry-on suitcase", unitAmount: 2000 },
  { id: "check_in", name: "Check-in suitcase", unitAmount: 3000 },
  { id: "fridge", name: "Mini-fridge", unitAmount: 2500 },
  { id: "bike", name: "Bicycle", unitAmount: 4000 },
  { id: "monitor", name: "TV / Monitor", unitAmount: 1600 },
  { id: "twin_mattress", name: "Twin mattress", unitAmount: 5000 },
  { id: "full_mattress", name: "Full mattress", unitAmount: 5500 },
  { id: "queen_mattress", name: "Queen mattress", unitAmount: 6000 },
  { id: "king_mattress", name: "King mattress", unitAmount: 8000 },
]

const apply = process.argv.includes("--apply")
const key = process.env.STRIPE_SECRET_KEY
if (!key) {
  console.error("STRIPE_SECRET_KEY is required")
  process.exit(1)
}

const mode = key.startsWith("sk_live_") ? "LIVE" : "TEST/SANDBOX"
const stripe = new Stripe(key)

console.log(`Mode: ${mode}`)
console.log(apply ? "Action: APPLY (will write to Stripe)\n" : "Action: DRY RUN (no writes)\n")

if (apply && key.startsWith("sk_live_")) {
  console.error("Refusing to apply catalog price changes with a live key. Use a test key first.")
  process.exit(1)
}

async function findProductByCatalogId(catalogId) {
  const existing = await stripe.products.search({
    query: `metadata['catalog_id']:'${catalogId}'`,
    limit: 1,
  })
  return existing.data[0] ?? null
}

async function findProductByName(name) {
  const existing = await stripe.products.search({
    query: `name:'${name.replace(/'/g, "\\'")}' AND active:'true'`,
    limit: 1,
  })
  return existing.data[0] ?? null
}

async function findLookupPrice(catalogId) {
  const prices = await stripe.prices.list({
    active: true,
    limit: 1,
    lookup_keys: [catalogId],
  })
  return prices.data[0] ?? null
}

async function ensureProduct(item) {
  let product =
    (await findProductByCatalogId(item.id)) ?? (await findProductByName(item.name))

  if (!product) {
    const aliases = {
      fridge: ["Mini-fridge", "Mini Fridge"],
      monitor: ["TV / Monitor", "Monitor / TV (boxed)"],
      large_box: ["Large box", "Large Box", "Large Box (18x18x16)"],
      backpack: ["Backpack"],
      bike: ["Bicycle"],
      carry_on: ["Carry-on suitcase", "Carry-On Suitcase"],
      check_in: ["Check-in suitcase", "Check-In Suitcase"],
    }
    for (const alias of aliases[item.id] ?? []) {
      product = await findProductByName(alias)
      if (product) break
    }
  }

  if (product) {
    if (apply) {
      product = await stripe.products.update(product.id, {
        name: item.name,
        active: true,
        metadata: { catalog_id: item.id },
      })
    }
    return { product, created: false }
  }

  if (!apply) {
    return { product: { id: "(new product)", name: item.name }, created: true }
  }

  product = await stripe.products.create({
    name: item.name,
    metadata: { catalog_id: item.id },
  })
  return { product, created: true }
}

function priceMatches(price, item) {
  return (
    price &&
    price.currency === "cad" &&
    price.unit_amount === item.unitAmount &&
    price.recurring?.interval === "month"
  )
}

const results = []

for (const item of CATALOG) {
  const current = await findLookupPrice(item.id)
  const { product, created } = await ensureProduct(item)
  const needsNewPrice = !priceMatches(current, item)

  console.log(`${item.id}`)
  console.log(`  product: ${created ? "create" : "reuse"} ${product.id} (${item.name})`)
  if (current) {
    console.log(
      `  current lookup price: ${current.id} · CAD ${((current.unit_amount ?? 0) / 100).toFixed(2)}/mo`
    )
  } else {
    console.log("  current lookup price: none")
  }

  if (!needsNewPrice) {
    console.log("  keep current price (amount already matches)\n")
    results.push({ catalogId: item.id, productId: product.id, priceId: current.id, created: false })
    continue
  }

  console.log(
    `  create new monthly CAD price · $${(item.unitAmount / 100).toFixed(0)} · lookup_key=${item.id}`
  )
  if (current) {
    console.log(`  leave old price ${current.id} active for existing subscriptions`)
  }

  if (!apply) {
    console.log("")
    results.push({
      catalogId: item.id,
      productId: product.id,
      priceId: "(new price)",
      created: true,
    })
    continue
  }

  const price = await stripe.prices.create({
    product: product.id,
    currency: "cad",
    unit_amount: item.unitAmount,
    recurring: { interval: "month" },
    lookup_key: item.id,
    transfer_lookup_key: true,
    nickname: `${item.name} monthly`,
    metadata: { catalog_id: item.id },
  })

  await stripe.products.update(product.id, { default_price: price.id })
  console.log(`  created ${price.id}\n`)
  results.push({ catalogId: item.id, productId: product.id, priceId: price.id, created: true })
}

console.log("Retired from new bookings (left unchanged in Stripe):")
console.log("  mirror, duffel, skis, desk_chair")
console.log("\nDEFAULT_PRICE_IDS snippet:\n")
console.log(results.map((r) => `  ${r.catalogId}: "${r.priceId}",`).join("\n"))
