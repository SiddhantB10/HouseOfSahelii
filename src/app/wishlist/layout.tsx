import type { Metadata } from "next";

// The wishlist page is a client component, so its browser-tab title lives here.
export const metadata: Metadata = { title: "Wishlist", robots: { index: false } };

export default function WishlistLayout({ children }: { children: React.ReactNode }) {
  return children;
}
