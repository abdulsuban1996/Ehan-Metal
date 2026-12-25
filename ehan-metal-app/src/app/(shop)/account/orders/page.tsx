import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { taka, toBn } from "@/lib/format";

export const metadata = { title: "আমার অর্ডার | এহান মেটাল" };

const labels: Record<string, string> = {
  new: "নতুন", confirmed: "নিশ্চিত", processing: "প্রস্তুত হচ্ছে", shipped: "পাঠানো হয়েছে", delivered: "ডেলিভারি হয়েছে", cancelled: "বাতিল",
};
const steps = ["new", "confirmed", "processing", "shipped", "delivered"];

export default async function MyOrders() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/account/orders");

  const { data: orders } = await supabase
    .from("orders")
    .select("id,order_no,status,total,created_at,order_items(name_snapshot,quantity)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <div className="flex items-end justify-between">
        <h1 className="font-display text-4xl font-light">আমার অর্ডার</h1>
        <form action="/auth/signout" method="post"><button className="h-11 px-2 text-sm text-muted hover:text-ink">সাইন আউট</button></form>
      </div>
      {!orders?.length ? (
        <div className="py-16 text-muted">
          <p>আপনি এখনো কোনো অর্ডার করেননি।</p>
          <Link href="/products" className="mt-4 inline-flex h-12 items-center bg-accent px-8 font-medium text-ink">প্রোডাক্ট দেখুন</Link>
        </div>
      ) : (
        <ul className="mt-8 space-y-4">
          {orders.map((o) => {
            const at = steps.indexOf(o.status);
            return (
              <li key={o.id} className="border border-stone bg-surface p-5">
                <div className="flex justify-between">
                  <p className="font-semibold">{toBn(o.order_no)}</p>
                  <p className="font-semibold">{taka(o.total)}</p>
                </div>
                <p className="text-sm text-muted">{toBn(new Date(o.created_at).toLocaleDateString("en-GB"))}</p>
                <p className="mt-2 text-sm">{o.order_items.map((i: { name_snapshot: string; quantity: number }) => `${i.name_snapshot} × ${toBn(i.quantity)}`).join(", ")}</p>
                {o.status === "cancelled" ? (
                  <p className="mt-3 text-sm text-danger">বাতিল হয়েছে</p>
                ) : (
                  <ol className="mt-4 grid grid-cols-5 gap-1 text-center text-xs">
                    {steps.map((s, i) => (
                      <li key={s}>
                        <div className={`h-1 ${i <= at ? "bg-accent" : "bg-stone"}`} />
                        <p className={`mt-1 ${i === at ? "font-medium text-ink" : "text-muted"}`}>{labels[s]}</p>
                      </li>
                    ))}
                  </ol>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
