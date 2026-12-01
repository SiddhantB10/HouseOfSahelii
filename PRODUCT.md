# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Shoppers in India, mostly women, buying small, pretty things. Four confirmed reasons to visit:

- **Gifting a friend (a "saheli")**: birthdays, Rakhi, festivals, "just because". They want something lovely that arrives ready to give.
- **Festive home decor**: households decorating for Diwali, Christmas and other festivals.
- **Treating themselves**: jewellery, candles, crockery and decor for their own home or wardrobe.
- **Bulk and return gifts**: weddings, baby showers, parties and corporate gifting, in quantity. Today these customers come in through the contact form; there is no bulk-order flow on the site.

Most visits are on phones. Most buyers pay by UPI, and many expect cash on delivery.

## Product Purpose

An online store for House of Sahelii: gifts and home pieces (keychains, jewellery, Diwali and Christmas decor, crockery, cutlery, candles, lights, toys, gift sets). Success means a shopper finds a giftable piece quickly, trusts the store enough to pay (or choose cash on delivery), and the owner can run orders, stock, shipping and GST invoices from one admin panel.

## Positioning

Two confirmed differentiators:

- **Ready-to-gift**: gift sets and giftable pieces that need no extra effort to give.
- **Affordable pretty things**: pretty, giftable pieces at accessible prices, most under ₹1,000.

Not claimed: handmade, own designs, or artisan sourcing. Do not imply them.

## Operating Context

- **Shopper flow:** browse by category or search → product page (options such as colour or size, delivery check by PIN code) → bag → checkout as guest or signed in → pay online (Razorpay: UPI, cards, net banking) or cash on delivery → order page, emails, tracking by order number.
- **Owner flow:** `/admin` for the dashboard, orders (status, Shiprocket, invoices), products (stock, options, photos, GST rate, HSN), coupons, review approval and contact messages.
- Indian commerce norms apply: prices in rupees including GST, GST invoices with CGST/SGST or IGST, 6-digit PIN codes, 10-digit mobile numbers, festival seasons drive demand.

## Capabilities and Constraints

- **Stack:** Next.js 15 (React 19) and Tailwind 4, with Supabase (database and login), Razorpay (payments), Resend (emails), Cloudflare R2 (photos) and Shiprocket (shipping). Hosted on Cloudflare Workers via OpenNext. Free-plan CPU limits apply.
- **Demo mode:** with no keys, the site runs on example products and takes no payment. Not yet live; the services are not yet connected.
- **Store rules** (in `src/lib/config.ts`): free shipping from ₹599, otherwise ₹70; cash on delivery up to ₹5,000 with a ₹49 fee.
- **Reviews:** only verified buyers can leave one, and the owner approves each before it shows.
- **Terminology:** "bag" (not cart), "saheli" (friend), "pieces" for products.
- **Undecided:** bulk and return-gift ordering, gift wrapping and note cards as an option at checkout, and real courier delivery estimates (need `SHIPROCKET_PICKUP_PINCODE`).

## Brand Commitments

- **Name:** House of Sahelii (double "i").
- **Tagline in use:** "Gifts and home, for your people."
- **Logo:** an arch with an "S" (`Logo` in `src/components/Nav.tsx`).
- **Voice in the existing copy:** warm and friendly, addressing the shopper as a saheli ("Thank you, saheli!"), in plain English.

## Evidence on Hand

- **Real product photos:** confirmed to exist or to be shot. Upload them through `/admin > Products` (stored on Cloudflare R2). Until then, products show generated gradient artwork. Never present stock photos or generated images as the real products.
- **Not yet available:** customer reviews, testimonials, press, sales figures and a social following. Do not fabricate any of them.
- **Placeholder copy:** the 12 demo products in `src/lib/demo-products.ts` are examples. The homepage "Our story" paragraph is placeholder text and needs the owner's real story.
- **Legal and seller details:** policy pages in `src/app/policies/[slug]/page.tsx` contain [bracketed] placeholders, and seller details come from the `SELLER_*` environment values. Both must be filled in before launch.

## Product Principles

1. **Giftability first.** Every surface should make it easy to find something to give and send it with no extra effort.
2. **Earn trust before payment.** Clear prices including tax, shipping rules, cash on delivery, the returns policy and seller details belong where the doubt arises, not hidden in the footer.
3. **Phone-first and UPI-first.** Design for a thumb on a mid-range Android phone on a patchy connection.
4. **Honest store.** Only real stock, real photos, real reviews and real numbers. No fake urgency, counts or testimonials.
5. **Easy for one owner to run.** Admin work should stay simple enough for a small team to keep up with orders during the festival rush.
