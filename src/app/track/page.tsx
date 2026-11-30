import type { Metadata } from "next";
import TrackForm from "@/components/TrackForm";

export const metadata: Metadata = { title: "Track your order" };

export default function TrackPage() {
  return (
    <main className="view narrow">
      <header className="hero">
        <div className="eyebrow">Track your order</div>
        <h1>Where is my parcel?</h1>
        <p className="lede">Enter the order number from your confirmation email and the email or phone you ordered with.</p>
      </header>
      <TrackForm />
    </main>
  );
}
