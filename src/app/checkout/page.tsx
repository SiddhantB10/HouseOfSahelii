import type { Metadata } from "next";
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
  if (user) {
    initial.email = user.email ?? "";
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
        <div className="eyebrow">Checkout</div>
        <h1>Where should we send it?</h1>
      </header>
      <CheckoutForm initial={initial} saved={saved} signedIn={Boolean(user)} live={liveCheckout} />
    </main>
  );
}
