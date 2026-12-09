# Simon Berger Studio

A gallery site for original glass portraits: browse the archive, request a work, commission a portrait, and pay only after the server has verified the transaction.

## Run

```bash
npm install
npm run setup
npm run dev
```

Open http://localhost:3000.

The administrator is created from `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env`. The desk is at `/admin`.

## Stack

Next.js, React, TypeScript, Tailwind, Prisma, and SQLite. SQLite keeps the project runnable without a separate database server. The schema uses integer cents and string token amounts so it can move to PostgreSQL by changing the datasource.

Photographs stay in `images/` and are streamed from `/media/archive/...`. Commission uploads go to private storage and are not public.

## Payments

No wallet address is hardcoded. Add a network, token, HTTPS RPC URL, and receiving address in the desk. Prices are in USD. A token amount is calculated from a live Coinbase spot rate and shown with the rate time before anyone sends funds.

An order is marked paid only after the server checks the network, destination, token, exact amount, and confirmations. The browser cannot mark an order paid by itself.

## What is intentionally unpublished

Prices, testimonials, a public email, and a receiving wallet are empty until you enter them. Dimensions are taken from archive filenames. Exhibition titles are taken from those filenames too.

## Mail

Without SMTP settings, messages are written to `data/outbox`.
