# House of Sahelii website

The online store for House of Sahelii, built from the shop prototype.

- **Website:** Next.js (React) + Tailwind CSS
- **Database and customer login:** Supabase
- **Payments:** Razorpay
- **Product photos:** Cloudflare R2
- **Order emails:** Resend
- **Shipping:** Shiprocket
- **Hosting:** Cloudflare (see "Going live")

## Run it on your computer

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

With no keys filled in, the site runs in **demo mode**: example products, a working bag, and a
checkout that takes no payment and saves nothing. Each service below switches on when you add its keys.

## Connect the services

Copy `.env.example` to `.env.local`, then fill in each section as you set the service up.
Restart `npm run dev` after every change to `.env.local`. Never share or commit `.env.local`.

### 1. Supabase (database and login)

1. Create a project at https://supabase.com.
2. Open **SQL Editor**, paste the whole of `supabase/schema.sql`, and run it.
3. Optional: run `supabase/seed.sql` to add the example products.
4. In **Project Settings > API**, copy the project URL, the `anon` key and the `service_role` key into
   `.env.local`. The service role key is a secret.
5. In **Authentication > URL Configuration**, set the Site URL to your website address and add
   `http://localhost:3000/auth/callback` and `https://YOUR-DOMAIN/auth/callback` to Redirect URLs.
6. Put your own email in `ADMIN_EMAILS`. Sign in on `/account` with that email, then open `/admin`.

### 2. Razorpay (payments)

1. Create an account at https://razorpay.com and finish KYC.
2. In **Settings > API Keys**, generate a key. Start with **test mode** keys.
3. Put the key id and secret in `.env.local`.
4. In **Settings > Webhooks**, add `https://YOUR-DOMAIN/api/razorpay/webhook` with the events
   `payment.captured` and `order.paid`. Use the same secret as `RAZORPAY_WEBHOOK_SECRET`.

Real checkout switches on when both Supabase and Razorpay keys are present.

### 3. Resend (order emails)

1. Create an account at https://resend.com and verify your domain.
2. Create an API key and set `RESEND_API_KEY` and `EMAIL_FROM`.

Without it, orders still work; no emails are sent.

### 4. Cloudflare R2 (product photos)

1. In Cloudflare, create an R2 bucket and turn on public access (a custom domain is best).
2. Create an R2 API token with read and write access to that bucket.
3. Fill in the five `R2_` values. `R2_PUBLIC_URL` is the bucket's public address.

Photos are uploaded from `/admin`. They are shrunk and converted to WebP in the browser first.
Products without a photo show the animated artwork from the prototype.

### 5. Shiprocket (shipping)

1. Create an account at https://www.shiprocket.in and add your pickup address.
2. In **Settings > API**, create an API user and put its email and password in `.env.local`.
3. `SHIPROCKET_PICKUP_LOCATION` must match the pickup location name in Shiprocket.

In `/admin`, paid orders get a **Send to Shiprocket** button.

### 6. Seller details (GST invoices)

Fill in the six `SELLER_` values: your registered business name, address, state, GSTIN, email and
phone. They print on every invoice and in the site footer. `SELLER_STATE` decides the tax split:
a customer in the same state gets CGST + SGST, anyone else gets IGST.

Each product has a GST rate and an HSN code, set in `/admin > Products`. **Confirm the right rate and
HSN code for each kind of product with your CA** before you sell; the default is 18%.

### 7. Check everything

Open `/admin`. The **Dashboard** tab ends with a **Service check** that tests each connection
(database tables, admin emails, Razorpay keys, Resend domain, R2 bucket, Shiprocket login, seller
details, site address) and says what is missing.

Then place two or three orders with Razorpay **test mode** keys
(test cards: https://razorpay.com/docs/payments/payments/test-card-details/):
check the confirmation email, the alert email to you, the invoice link, stock going down,
sending one to Shiprocket, and marking it shipped. Swap to live Razorpay keys only after that works.

## Running the store (`/admin`)

- **Dashboard:** sales today / 7 days / 30 days, best sellers, low stock, things waiting on you, service check.
- **Orders:** search by order number, name, email or phone; filter by status; change status (marking
  "shipped" emails the customer); send to Shiprocket; open and print the GST invoice.
- **Products:** add and edit products, photos, stock, GST rate and HSN code.
- **Coupons:** percent or rupee discounts, minimum order, cap, usage limit, start and end dates.
  `WELCOME10` (10% off orders of ₹499+, up to ₹300) is created by `schema.sql`.
- **Reviews:** only customers who bought the product can review it. Reviews appear after you approve them.
- **Messages:** contact form messages. You also get each one by email.

Customers get: wishlist, saved addresses, coupons at checkout, order tracking at `/track`
(order number + email or phone), a GST invoice on each order page, and a contact form at `/contact`.

## How an order flows

1. The customer fills the bag (saved in their browser) and opens checkout.
2. The server checks prices and stock, saves the order as `pending`, and opens a Razorpay order.
3. The customer pays. The server verifies Razorpay's signature, marks the order `paid`, reduces
   stock and emails the confirmation. The Razorpay webhook does the same if the customer closes the tab.
4. In `/admin` you send the order to Shiprocket (`packed`), then mark it `shipped` and `delivered`.

## What is tested and what is not

- Tested in demo mode, in a real browser on desktop and phone sizes: every page, wishlist, coupons,
  the bag-to-order flow, tracking and contact forms, and every admin tab including invoices.
  The production build and the Cloudflare build both pass, and the site runs under Cloudflare's local preview.
- Not yet tested against real accounts: Supabase, Razorpay, Resend, R2 and Shiprocket. The code follows
  each service's documented API; use the service check and Razorpay test mode (step 7) before launch.

## Settings you will want to change

- `src/lib/config.ts`: free-shipping threshold, flat shipping fee, default parcel box size,
  low-stock level, GST rate on shipping.
- `src/app/policies/[slug]/page.tsx`: policy text. Fill in everything in [brackets] and have it reviewed.

## Going live on Cloudflare

The site is set up for Cloudflare Workers through the OpenNext adapter (`wrangler.jsonc`,
`open-next.config.ts`).

1. Run `npm run preview` once. It builds the site the way Cloudflare runs it and opens it locally.
2. Run `npx wrangler login` and sign in to your Cloudflare account in the browser window it opens.
3. Add each **secret** to Cloudflare, one at a time (it asks you to paste the value):
   ```bash
   npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
   ```
   Do this for `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_EMAILS`, `STORE_ALERT_EMAIL`, `RAZORPAY_KEY_SECRET`,
   `RAZORPAY_WEBHOOK_SECRET`, `RESEND_API_KEY`, `EMAIL_FROM`, all five `R2_` values, the three
   `SHIPROCKET_` values and the six `SELLER_` values.
4. The `NEXT_PUBLIC_` values are built into the pages, so they must be in `.env.local` (or
   `.env.production`) on your computer when you deploy. Set `NEXT_PUBLIC_SITE_URL` to `https://YOUR-DOMAIN`.
5. Run `npm run deploy`. It prints a `*.workers.dev` address; check the site there.
6. In Cloudflare, add your domain (its DNS must be on Cloudflare), then open **Workers & Pages >
   house-of-sahelii > Settings > Domains & Routes** and add it as a custom domain.
7. Update the addresses that point at the site: Supabase redirect URLs and Site URL, and the
   Razorpay webhook URL.

To publish later changes, run `npm run deploy` again.

**Plan limits:** the free Workers plan allows 100,000 requests a day and 10 ms of CPU time per
request. Pages that read the database may go over that and fail with errors under load. If you see
that, switch to Workers Paid ($5 a month) in Cloudflare.

## Good to know

- Stock is reduced when an order is paid, not when it is added to a bag. Two people paying for the
  last piece at the same moment can both succeed; you would refund one.
- Deleting an account removes the customer's login. Their past orders are kept for your records.
- `/order/<id>` pages can be opened by anyone with the link, so they show only part of the address.
- Invoice links in emails carry a signed token, so only the customer (and you) can open them.
- After changing `supabase/schema.sql`, run it again in the SQL Editor; it is safe to run more than once.
