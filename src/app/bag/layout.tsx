import type { Metadata } from "next";

// The bag page is a client component, so its browser-tab title lives here.
export const metadata: Metadata = { title: "Your bag", robots: { index: false } };

export default function BagLayout({ children }: { children: React.ReactNode }) {
  return children;
}
