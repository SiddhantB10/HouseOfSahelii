import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { inr, site } from "@/lib/config";

// Starter policy text. Everything in [brackets] is yours to fill in, and a CA or lawyer
// should review these pages before launch.
const policies: Record<string, { title: string; body: string[] }> = {
  shipping: {
    title: "Shipping policy",
    body: [
      `We ship across India through our courier partners. Orders of ${inr(site.freeShippingMin)} or more ship free; smaller orders have a flat ${inr(site.flatShipping)} shipping fee.`,
      "Orders are dispatched within [2] working days. Delivery usually takes [4 to 7] working days after dispatch, depending on your PIN code.",
      "You will get an email when your order ships, with a tracking number where the courier provides one.",
      "If a parcel arrives damaged, please record an unboxing video and contact us within 48 hours of delivery.",
    ],
  },
  returns: {
    title: "Returns and refunds",
    body: [
      "Damaged or wrong item: tell us within 48 hours of delivery with photos or an unboxing video, and we will replace it or refund you in full.",
      "Changed your mind: unused items in their original packaging can be returned within [7] days of delivery. Return shipping is paid by the customer unless the fault is ours.",
      "Not returnable: personalised items, earrings (for hygiene reasons) and items bought on sale. [Edit this list to match what you decide.]",
      "Refunds go back to the original payment method within [5 to 7] working days after we receive and check the return.",
    ],
  },
  privacy: {
    title: "Privacy policy",
    body: [
      "We collect the details you give us at checkout (name, email, phone number and delivery address) to process and deliver your order and to send you order updates.",
      "Payments are handled by Razorpay. We never see or store your card, UPI or bank details.",
      "We share your delivery details with our courier partners only so they can deliver your order. We do not sell your data.",
      "We use basic analytics to understand how the site is used. You can ask us to correct or delete your personal data by writing to [email]. Order records are kept as tax rules require.",
      "[Have a lawyer review this page against India's Digital Personal Data Protection Act before launch.]",
    ],
  },
  terms: {
    title: "Terms of service",
    body: [
      "This website is run by [registered business name], [address]. By placing an order you agree to these terms.",
      "All prices are in Indian rupees and include applicable taxes. We may change prices and availability at any time, but not for orders you have already paid for.",
      "Product photos are as accurate as we can make them; colours can vary slightly between screens. Handmade pieces may have small variations.",
      "If we cannot fulfil a paid order, we will refund you in full.",
      "These terms are governed by the laws of India. [Add your jurisdiction, e.g. courts of your city.]",
    ],
  },
  grievance: {
    title: "Grievance officer",
    body: [
      "If you have a complaint about an order or about this website, please contact our grievance officer.",
      "Name: [name]",
      "Email: [email]",
      "Phone: [number], [working days and hours]",
      "Address: [registered business name], [address]",
      "We acknowledge complaints within [48 hours] and aim to resolve them within [one month]. [Confirm these timelines against the Consumer Protection (E-Commerce) Rules with your CA or lawyer.]",
    ],
  },
};

type Params = Promise<{ slug: string }>;

export function generateStaticParams() {
  return Object.keys(policies).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  return { title: policies[slug]?.title ?? "Not found" };
}

export default async function PolicyPage({ params }: { params: Params }) {
  const { slug } = await params;
  if (slug === "contact") redirect("/contact"); // the old address of the contact page
  const policy = policies[slug];
  if (!policy) notFound();
  return (
    <main className="view narrow">
      <header className="hero">
        <div className="eyebrow">House of Sahelii</div>
        <h1>{policy.title}</h1>
      </header>
      <section className="sheet glass prose">
        {policy.body.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </section>
    </main>
  );
}
