import type { Metadata } from "next";
import { notFound } from "next/navigation";
import InvoiceView from "@/components/InvoiceView";
import PrintButton from "@/components/PrintButton";
import { hasSupabaseAdmin, seller } from "@/lib/env";
import { invoiceTokenOk } from "@/lib/invoice";
import { getOrder } from "@/lib/orders";
import { currentAdmin, currentUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Invoice", robots: { index: false } };

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

// Open to: the store admin, the signed-in customer who placed the order,
// or anyone holding the secret link from the confirmation email.
export default async function InvoicePage({ params, searchParams }: Props) {
  if (!hasSupabaseAdmin) notFound();
  const { id } = await params;
  const { k } = await searchParams;
  const order = await getOrder(id);
  if (!order || ["pending", "cancelled"].includes(order.status)) notFound();

  const allowed =
    (await invoiceTokenOk(order.id, k)) ||
    Boolean(await currentAdmin()) ||
    ((await currentUser())?.id === order.user_id && order.user_id !== null);
  if (!allowed) notFound();

  return (
    <main className="view">
      <div className="no-print" style={{ display: "flex", justifyContent: "center" }}>
        <PrintButton />
      </div>
      <InvoiceView order={order} seller={seller()} />
    </main>
  );
}
