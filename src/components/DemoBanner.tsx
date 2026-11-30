import { hasSupabase } from "@/lib/config";

export default function DemoBanner() {
  if (hasSupabase) return null;
  return (
    <p className="banner" role="note">
      Demo mode: these are example products and checkout does not take payment. Connect Supabase and
      Razorpay (see README) to go live.
    </p>
  );
}
