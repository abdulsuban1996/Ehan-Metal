import Link from "next/link";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { taka, toBn } from "@/lib/format";

export const metadata = { title: "অর্ডার সম্পন্ন | এহান মেটাল", robots: { index: false } };

const labels: Record<string, string> = {
  new: "নতুন", confirmed: "নিশ্চিত", processing: "প্রস্তুত হচ্ছে", shipped: "পাঠানো হয়েছে", delivered: "ডেলিভারি হয়েছে", cancelled: "বাতিল",
};

export default async function OrderPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(token) || !process.env.SUPABASE_SERVICE_ROLE_KEY) notFound();

  const { data: order } = await createAdminClient()
    .from("orders")
    .select("order_no,customer_name,phone,district,area,address,subtotal,delivery_charge,total,status,created_at,order_items(name_snapshot,price_snapshot,quantity)")
    .eq("public_token", token)
    .maybeSingle();
  if (!order) notFound();

  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      <p className="text-sm tracking-[0.3em] text-accent uppercase">ধন্যবাদ</p>
      <h1 className="mt-2 font-display text-5xl font-light">অর্ডার সম্পন্ন হয়েছে</h1>
      <p className="mt-3 text-muted">আপনার অর্ডার নম্বর <span className="font-semibold text-ink">{toBn(order.order_no)}</span>। আমরা শীঘ্রই ফোন করে অর্ডার নিশ্চিত করব।</p>

      <div className="mt-8 border border-stone bg-surface p-5">
        <p className="text-sm text-muted">অবস্থা: <span className="font-medium text-ink">{labels[order.status]}</span></p>
        <ul className="mt-4 divide-y divide-stone text-sm">
          {order.order_items.map((i: { name_snapshot: string; price_snapshot: number; quantity: number }, k: number) => (
            <li key={k} className="flex justify-between py-2"><span>{i.name_snapshot} × {toBn(i.quantity)}</span><span>{taka(i.price_snapshot * i.quantity)}</span></li>
          ))}
        </ul>
        <dl className="mt-3 space-y-1 border-t border-stone pt-3 text-sm">
          <div className="flex justify-between"><dt className="text-muted">সাবটোটাল</dt><dd>{taka(order.subtotal)}</dd></div>
          <div className="flex justify-between"><dt className="text-muted">ডেলিভারি চার্জ</dt><dd>{taka(order.delivery_charge)}</dd></div>
          <div className="flex justify-between text-base font-semibold"><dt>মোট (ক্যাশ অন ডেলিভারি)</dt><dd>{taka(order.total)}</dd></div>
        </dl>
      </div>

      <div className="mt-6 text-sm text-muted">
        <p className="font-medium text-ink">ডেলিভারির ঠিকানা</p>
        <p>{order.customer_name}, {toBn(order.phone)}</p>
        <p>{order.address}, {order.area} {order.district}</p>
      </div>

      <h2 className="mt-8 font-medium">এরপর কী হবে?</h2>
      <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-muted">
        <li>আমাদের টিম ফোন করে অর্ডার নিশ্চিত করবে।</li>
        <li>পণ্য প্যাকেজ করে আপনার ঠিকানায় পাঠানো হবে।</li>
        <li>পণ্য হাতে পেয়ে টাকা পরিশোধ করুন।</li>
      </ol>
      <p className="mt-6 text-xs text-muted">এই পেজের লিংকটি সংরক্ষণ করুন, এখান থেকে অর্ডারের অবস্থা দেখা যাবে।</p>
      <Link href="/products" className="mt-6 inline-flex h-12 items-center border border-ink px-6 transition hover:bg-ink hover:text-paper">আরও কেনাকাটা করুন</Link>
    </div>
  );
}
