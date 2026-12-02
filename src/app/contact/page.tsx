import type { Metadata } from "next";
import Link from "next/link";
import ContactForm from "@/components/ContactForm";
import { seller } from "@/lib/env";

export const metadata: Metadata = { title: "Contact us" };

export default function ContactPage() {
  const s = seller();
  // Each detail shows only once it is really set (the SELLER_* values), never as [placeholder] text
  const real = (v: string) => Boolean(v) && !v.startsWith("[");
  const lines: [string, string][] = [
    ["Email", s.email],
    ["Phone / WhatsApp", s.phone],
    ["Address", real(s.name) && real(s.address) ? `${s.name}, ${s.address}` : ""],
  ];
  const shown = lines.filter(([, v]) => real(v));
  return (
    <main className="view narrow">
      <header className="hero">
        <h1>We would love to hear from you</h1>
        <p className="lede">
          Questions about an order, a gift idea, or bulk orders for an event? Write to us and we will reply soon.
        </p>
      </header>
      <ContactForm />
      <section className="sheet glass prose">
        {shown.length > 0 ? (
          <p>
            {shown.map(([label, v], i) => (
              <span key={label}>
                {i > 0 ? <br /> : null}
                <b>{label}:</b> {v}
              </span>
            ))}
          </p>
        ) : null}
        <p className="muted">
          Have an order? <Link href="/track">Track it here</Link>. Complaints can also go to our{" "}
          <Link href="/policies/grievance">grievance officer</Link>.
        </p>
      </section>
    </main>
  );
}
