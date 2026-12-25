import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/admin";
import { taka, toBn } from "@/lib/format";
import { PrintButton } from "@/components/PrintButton";

export const dynamic = "force-dynamic";

export default async function Invoice({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ layout?: string }> }) {
  const { id } = await params;
  const { layout } = await searchParams;
  const { supabase } = await requireStaff();
  const receipt = layout === "receipt";

  const [{ data: o }, { data: shop }] = await Promise.all([
    supabase.from("orders").select("*,order_items(name_snapshot,price_snapshot,quantity)").eq("id", id).maybeSingle(),
    supabase.from("settings").select("value").eq("key", "shop").maybeSingle(),
  ]);
  if (!o) notFound();
  const s = (shop?.value ?? {}) as { name?: string; phone?: string; address?: string };

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2 print:hidden">
        <Link href={`/admin/orders/${id}`} className="grid h-11 place-items-center border border-stone px-5 text-sm">← ফিরে যান</Link>
        <Link href={`?layout=${receipt ? "a4" : "receipt"}`} className="grid h-11 place-items-center border border-stone px-5 text-sm">{receipt ? "A4 ইনভয়েস" : "ছোট রসিদ"}</Link>
        <PrintButton />
      </div>

      <div className={`mx-auto bg-white p-8 text-sm text-black print:p-0 ${receipt ? "max-w-[300px] text-xs" : "max-w-[794px]"}`}>
        <header className="flex items-start justify-between border-b border-black pb-3">
          <div>
            <h1 className="font-display text-2xl tracking-[0.15em] uppercase">{s.name && /[A-Za-z]/.test(s.name) ? s.name : "Ehan Metal"}</h1>
            <p>{s.address || "শোরুমের ঠিকানা"}</p>
            <p>{s.phone || ""}</p>
          </div>
          <div className="text-right">
            <p className="text-lg font-semibold">{o.source === "manual" ? "ক্যাশ মেমো" : "ইনভয়েস"}</p>
            <p>{toBn(o.order_no)}</p>
            <p>{toBn(new Date(o.created_at).toLocaleDateString("en-GB"))}</p>
          </div>
        </header>

        <section className="mt-3">
          <p className="font-medium">{o.customer_name}</p>
          <p>{o.phone !== "-" ? toBn(o.phone) : ""}</p>
          {o.address && <p>{o.address}{o.area ? `, ${o.area}` : ""}{o.district ? `, ${o.district}` : ""}</p>}
        </section>

        <table className="mt-4 w-full">
          <thead><tr className="border-y border-black text-left"><th className="py-1">পণ্য</th><th className="py-1 text-right">দর</th><th className="py-1 text-right">পরিমাণ</th><th className="py-1 text-right">মোট</th></tr></thead>
          <tbody>
            {o.order_items.map((i: { name_snapshot: string; price_snapshot: number; quantity: number }, k: number) => (
              <tr key={k} className="border-b border-neutral-300">
                <td className="py-1">{i.name_snapshot}</td><td className="py-1 text-right">{taka(i.price_snapshot)}</td>
                <td className="py-1 text-right">{toBn(i.quantity)}</td><td className="py-1 text-right">{taka(i.price_snapshot * i.quantity)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <dl className="mt-3 ml-auto w-64 space-y-1">
          <div className="flex justify-between"><dt>সাবটোটাল</dt><dd>{taka(o.subtotal)}</dd></div>
          {Number(o.discount) > 0 && <div className="flex justify-between"><dt>ছাড়</dt><dd>− {taka(o.discount)}</dd></div>}
          {Number(o.delivery_charge) > 0 && <div className="flex justify-between"><dt>ডেলিভারি</dt><dd>{taka(o.delivery_charge)}</dd></div>}
          <div className="flex justify-between border-t border-black pt-1 text-base font-semibold"><dt>মোট</dt><dd>{taka(o.total)}</dd></div>
          <div className="flex justify-between"><dt>জমা</dt><dd>{taka(o.paid_amount)}</dd></div>
          <div className="flex justify-between font-medium"><dt>বাকি</dt><dd>{taka(o.due_amount)}</dd></div>
        </dl>

        <footer className="mt-8 text-center">ধন্যবাদ। আবার আসবেন।</footer>
      </div>
    </div>
  );
}
