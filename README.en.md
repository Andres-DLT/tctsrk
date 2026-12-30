# TCT$RK

[Open the live site](https://tctsrk.andresdlt.chatgpt.site) · [Documentación en español](README.md) · [Portfolio](https://andres-dlt.github.io/?lang=en)

See how a clothing storefront connects size and quantity selection to server-side checkout.

## Try it

Choose a size, add one item and change its quantity. Compare the displayed subtotal with the unit price. Stop before payment on the live store.

## How it works

The browser gives immediate feedback while the API reads authoritative prices from the catalog. A server-controlled price keeps the amount used to prepare a payment consistent with the product data. The database schema shows which order information persists.

## Verify locally

With Node 22.12 or later, run `npm ci` and `npm test`. The offline suite checks cart validation, catalog prices and webhook handling. Reserve end-to-end payment tests for a separate Stripe test environment.

## Read the source

- [`lib/catalog.json`](lib/catalog.json)
- [`pages/api/`](pages/api/)
- [`lib/api.js`](lib/api.js)
- [`supabase/setup.sql`](supabase/setup.sql)
