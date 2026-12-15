# Repository Guidelines

## Stack

ShopLedger is a Node.js application using Express 4 and `body-parser`. Its browser UI is plain HTML, CSS, and JavaScript served from `public/`. Persistence is a local JSON file (`data/db.json`) read and written by `lib/store.js`; there is no database service or frontend build system.

## Module Map

- `server.js` creates the Express app, serves `public/`, mounts routes, and renders the invoice endpoint.
- `routes/` contains the products, orders, customers, and reports/pricing API handlers.
- `lib/` contains business logic: orders, inventory, pricing, coupons, tax, khata ledger, reports, invoices, dates, and JSON storage.
- `config.js` holds port, shop, tax, inventory, and coupon settings.
- `public/` contains the UI and styles; `data/db.json` contains application data.

## Commands

- `npm start` — starts the server (`PORT` overrides the default port 3000).
- `node --test` — runs Node's built-in test runner. No test framework is configured beyond `node:test`.
- `npm test` — currently exits with “no test specified”.

No build, lint, or formatting commands are configured.

## Change and Test Rules

- Before changing behavior, write characterization tests that capture the current behavior and then cover the intended change.
- Change only the module the ticket is about. Avoid unrelated cleanup or edits to neighboring modules.
- Tests must never read from or write to `data/db.json`; use in-memory fixtures or isolated temporary copies.
- Do not add dependencies. Keep code consistent with the existing CommonJS, callback-based JavaScript style.