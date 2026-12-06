# FREQ. Audio

A fictional wireless audio store built around a scroll-driven, real-time Three.js headset. The hero also supports drag, arrow keys, and a spin button. It uses a product render on browsers without WebGL and respects the reduced-motion preference.

The catalog includes category filters, search, sorting, product details, and artwork. The shopping bag and wishlist are saved on the current device. Customers sign in or create an account before checkout. Signed-in customers can place demo orders, view their order history, and save a delivery address.

Checkout simulates payment and uses server-side prices and stock. No card details are requested. The administrator can manage products and stock, view demo sales, and update order status.

## Run locally

Requires Node.js 22.13 or newer.

```sh
npm ci
npm run build
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_flashy_proemial_gods.sql
npm start
```

Open the local URL printed by Wrangler. Apply the migration once per local database. The first catalog request seeds the three demo products.

To try administration locally, create an account using the storefront. Run the following with that account’s email, then reopen the account panel after refreshing the page.

```sh
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --command "UPDATE users SET role = 'admin' WHERE email = 'admin@example.test';"
```

Use a dedicated demo email and a unique demo password. Registration creates customer accounts. Production role changes require database operator access.

## Application and data

The storefront lives in `app/store.html` and `public/`. The storefront and JSON API run in a Vinext Cloudflare Worker. Cloudflare D1 persists products, users, sessions, and order snapshots. Users authenticate with salted password hashes and server-side sessions. Order creation records the price and delivery details used at checkout and atomically updates stock. If an eligible order is cancelled, its inventory is returned.

| API | Methods | Purpose |
| --- | --- | --- |
| `/api/products` | GET | List current products and stock |
| `/api/auth/session` | GET | Read account session |
| `/api/auth/register`, `/api/auth/login`, `/api/auth/logout` | POST | Manage account access |
| `/api/address` | PUT | Save the signed-in customer’s address |
| `/api/orders` | GET, POST | List accessible orders and place a demo order as a signed-in customer |
| `/api/orders/:id` | GET | Read an accessible order |
| `/api/admin` | GET | Read administrator order and sales data |
| `/api/admin/products`, `/api/admin/products/:id` | POST, PUT, DELETE | Manage inventory |
| `/api/admin/orders/:id` | PATCH | Advance or cancel an eligible order |

Hosted deployment uses the `DB` binding in `.openai/hosting.json`. The database schema is in `db/schema.ts` and the migration is in `drizzle/`.

## Artwork

The product photography in `public/assets/` was created with the built-in ImageGen tool. The catalog brief used a three-panel studio contact sheet showing graphite headphones under cobalt light, wireless earbuds against teal, and a cylindrical speaker against violet. The hero brief specified a transparent, three-quarter product cutout with cobalt and ultraviolet edge lighting. The technology feature brief placed floating graphite headphones against a right-weighted cobalt studio background with orbital rings.

The interactive headset is built from geometries in `public/headset.js`. The bundled Three.js library is distributed under the MIT license in `public/assets/three-license.txt`.
