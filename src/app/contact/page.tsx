import type { Metadata } from "next";
import Link from "next/link";
import ContactForm from "@/components/ContactForm";
import { seller } from "@/lib/env";

export const metadata: Metadata = { title: "Contact us" };

export default function ContactPage() {
  const s = seller();
  return (
    <main className="view narrow">
      <header className="hero">
        <div className="eyebrow">Contact us</div>
        <h1>We would love to hear from you</h1>
        <p className="lede">
          Questions about an order, a gift idea, or bulk orders for an event? Write to us and we will reply soon.
        </p>
      </header>
      <ContactForm />
      <section className="sheet glass prose">
        <p>
          <b>Email:</b> {s.email}
          <br />
          <b>Phone / WhatsApp:</b> {s.phone}
          <br />
          <b>Address:</b> {s.name}, {s.address}
        </p>
        <p className="muted">
          Have an order? <Link href="/track">Track it here</Link>. Complaints can also go to our{" "}
          <Link href="/policies/grievance">grievance officer</Link>.
        </p>
      </section>
    </main>
  );
}
