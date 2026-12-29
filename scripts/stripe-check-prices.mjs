/**
 * Diagnose which Stripe account/mode a key points at and whether catalog
 * lookup keys resolve.
 *
 * Usage:
 *   $env:STRIPE_SECRET_KEY="sk_live_..."; node scripts/stripe-check-prices.mjs
 */

import Stripe from "stripe"

const CATALOG_IDS = [
  "backpack",
  "large_box",
  "carry_on",
  "check_in",
  "fridge",
  "bike",
  "monitor",
  "twin_mattress",
  "full_mattress",
  "queen_mattress",
  "king_mattress",
  "protection",
]

const key = process.env.STRIPE_SECRET_KEY
if (!key) {
  console.error("STRIPE_SECRET_KEY is required")
  process.exit(1)
}

const stripe = new Stripe(key)

console.log(`Key prefix: ${key.slice(0, 8)}...`)
console.log(`Mode: ${key.startsWith("sk_live_") ? "LIVE" : "TEST/SANDBOX"}\n`)

try {
  const account = await stripe.accounts.retrieve()
  console.log(`Account: ${account.id}`)
  console.log(`Charges enabled: ${account.charges_enabled}`)
  console.log(`Payouts enabled: ${account.payouts_enabled}\n`)
} catch (err) {
  console.log(`Could not read account: ${err.message}\n`)
}

// Stripe caps prices.list lookup_keys at 10 per request; batch them.
const found = new Map()
try {
  for (let i = 0; i < CATALOG_IDS.length; i += 10) {
    const batch = CATALOG_IDS.slice(i, i + 10)
    const prices = await stripe.prices.list({
      active: true,
      limit: 100,
      lookup_keys: batch,
    })
    for (const price of prices.data) {
      if (price.lookup_key) found.set(price.lookup_key, price)
    }
  }
} catch (err) {
  console.error(`prices.list failed: ${err.message}`)
  console.error("If this is a restricted key, it needs read access to Prices.")
  process.exit(1)
}

console.log("Lookup key resolution:")
let missing = 0
for (const id of CATALOG_IDS) {
  const price = found.get(id)
  if (price) {
    const amount = ((price.unit_amount ?? 0) / 100).toFixed(2)
    console.log(`  OK      ${id} -> ${price.id} (${price.currency.toUpperCase()} ${amount})`)
  } else {
    missing += 1
    console.log(`  MISSING ${id}`)
  }
}

console.log(
  missing === 0
    ? "\nAll lookup keys resolve. Checkout should work with this key."
    : `\n${missing} lookup key(s) missing. Run scripts/sync-stripe-catalog.mjs with THIS key.`
)
