import type { Metadata } from "next";
import { SignIn } from "@/components/AccountBits";
import CheckoutForm from "@/components/CheckoutForm";
import { hasSupabase } from "@/lib/config";
import { liveCheckout } from "@/lib/env";
import { currentUser, supabaseServer } from "@/lib/supabase/server";
import type { Customer, SavedAddress } from "@/lib/types";

// Depends on who is signed in, so it is never cached.
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default async function CheckoutPage() {
  const initial: Customer = {
    name: "",
    email: "",
    phone: "",
    address: { line1: "", line2: "", city: "", state: "", pincode: "" },
  };
  let saved: SavedAddress[] = [];

  // Signed-in customers can pick one of their saved addresses.
  const user = hasSupabase ? await currentUser() : null;
  if (hasSupabase && !user) {
    return (
      <main className="view narrow">
        <header className="hero">
          <h1>Sign in to check out</h1>
          <p className="lede">Your bag is saved. Sign in or create an account, and you will go straight on to checkout.</p>
        </header>
        <section className="sheet glass">
          <SignIn />
        </section>
      </main>
    );
  }
  if (user) {
    initial.email = user.email ?? "";
    // Details from the customer's profile, until a saved address fills them in
    const m = user.user_metadata ?? {};
    if (typeof m.full_name === "string") initial.name = m.full_name;
    if (typeof m.phone === "string") initial.phone = m.phone;
    const supabase = await supabaseServer();
    const { data } = await supabase
      .from("addresses")
      .select("id, label, name, phone, line1, line2, city, state, pincode, is_default")
      .order("is_default", { ascending: false })
      .order("created_at", { ascending: true });
    saved = (data ?? []) as SavedAddress[];
    const first = saved[0];
    if (first) {
      initial.name = first.name;
      initial.phone = first.phone;
      initial.address = { line1: first.line1, line2: first.line2, city: first.city, state: first.state, pincode: first.pincode };
    }
  }

  return (
    <main className="view narrow">
      <header className="hero">
        <h1>Where should we send it?</h1>
      </header>
      <CheckoutForm initial={initial} saved={saved} signedIn={Boolean(user)} live={liveCheckout} />
    </main>
  );
}
