// Razorpay through its REST API (no SDK, so it also runs on Cloudflare Workers).

function authHeader(): string {
  const id = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID as string;
  const secret = process.env.RAZORPAY_KEY_SECRET as string;
  return "Basic " + btoa(`${id}:${secret}`);
}

export async function createRazorpayOrder(input: {
  amountRupees: number;
  receipt: string;
}): Promise<{ id: string; amount: number }> {
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: { Authorization: authHeader(), "Content-Type": "application/json" },
    body: JSON.stringify({
      amount: input.amountRupees * 100, // Razorpay works in paise
      currency: "INR",
      receipt: input.receipt,
    }),
  });
  if (!res.ok) {
    throw new Error(`Razorpay order failed (${res.status}): ${await res.text()}`);
  }
  const data = (await res.json()) as { id: string; amount: number };
  return { id: data.id, amount: data.amount };
}
