import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return (
    <main className="view narrow">
      <header className="hero">
        <h1>We could not find that page</h1>
        <p className="lede">It may have moved, or the product may have sold out.</p>
      </header>
      <p style={{ textAlign: "center", margin: 0 }}>
        <Link className="btn" href="/shop">
          Back to the shop
        </Link>
      </p>
    </main>
  );
}
