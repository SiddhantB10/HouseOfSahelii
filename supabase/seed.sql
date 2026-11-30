-- Example products so the shop is not empty on day one.
-- Run after schema.sql. Replace these with your real products from /admin.

insert into public.products (slug, sku, name, description, category, price, mrp, stock, weight_grams) values
  ('dil-jharokha-keychain', 'HOS-KEY-0001', 'Dil Jharokha Keychain', 'Example product. A little arch-and-heart keychain for keys, bags and best friends.', 'Keychains', 249, null, 25, 60),
  ('chandbali-jhumkas', 'HOS-JWL-0001', 'Chandbali Jhumkas', 'Example product. Gold-tone chandbali jhumkas with pearl drops.', 'Jewellery', 899, 1099, 12, 90),
  ('gulabi-chai-cup-set', 'HOS-CRK-0001', 'Gulabi Chai Cup Set', 'Example product. A set of blush-pink chai cups for slow evenings.', 'Crockery', 1299, null, 8, 900),
  ('marigold-toran', 'HOS-DIW-0001', 'Marigold Toran', 'Example product. A reusable marigold door toran for festive welcomes.', 'Diwali decor', 499, null, 20, 250),
  ('golden-bauble-set', 'HOS-XMS-0001', 'Golden Bauble Set', 'Example product. Six shatter-resistant baubles in gold and blush.', 'Christmas decor', 399, 499, 30, 300),
  ('jharokha-lantern', 'HOS-LGT-0001', 'Jharokha Lantern', 'Example product. A cut-work metal lantern for tealights. No wiring.', 'Lights', 749, null, 10, 450),
  ('saheli-gift-box', 'HOS-GFT-0001', 'Saheli Gift Box', 'Example product. A ready-to-gift box with a keychain, earrings and a note card.', 'Gift sets', 999, null, 15, 400),
  ('pearl-hair-pins', 'HOS-JWL-0002', 'Pearl Hair Pins', 'Example product. A pair of pearl hair pins for festive hair.', 'Jewellery', 299, null, 18, 40),
  ('rose-oud-candle', 'HOS-CND-0001', 'Rose Oud Candle', 'Example product. A soy-blend scented candle in a blush glass jar.', 'Candles', 449, null, 14, 350),
  ('golden-dessert-spoons', 'HOS-CUT-0001', 'Golden Dessert Spoons', 'Example product. A set of six gold-tone dessert spoons.', 'Cutlery', 599, 749, 9, 220),
  ('wooden-spinning-tops', 'HOS-TOY-0001', 'Wooden Spinning Tops', 'Example product. A set of three hand-painted wooden lattu tops.', 'Toys', 349, null, 16, 180),
  ('tassel-bag-charm', 'HOS-KEY-0002', 'Tassel Bag Charm', 'Example product. A wine-and-gold tassel charm for bags and keys.', 'Keychains', 199, null, 22, 40)
on conflict (slug) do nothing;
