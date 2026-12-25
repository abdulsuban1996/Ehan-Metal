import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/admin";
import { taka, toBn } from "@/lib/format";
import { paySupplier, cancelPurchase } from "../actions";

export const dynamic = "force-dynamic";

export default async function SupplierDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; ok?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase } = await requireStaff(true);

  const [{ data: s }, { data: bal }, { data: purchases }, { data: pays }] = await Promise.all([
    supabase.from("suppliers").select("*").eq("id", id).maybeSingle(),
    supabase.from("supplier_balances").select("payable").eq("supplier_id", id).maybeSingle(),
    supabase.from("purchases").select("id,purchase_date,total,paid_amount,status,note,purchase_items(quantity,cost_price,products(name))").eq("supplier_id", id).order("purchase_date", { ascending: false }),
    supabase.from("supplier_payments").select("id,amount,method,note,created_at").eq("supplier_id", id).order("created_at", { ascending: false }),
  ]);
  if (!s) notFound();
  const payable = Number(bal?.payable ?? 0);
  const field = "h-11 w-full border border-stone bg-surface px-3 text-sm";

  return (
    <>
      <Link href="/admin/suppliers" className="text-sm text-muted hover:text-ink">← সব সাপ্লায়ার</Link>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">{s.name}</h1>
        <Link href={`/admin/purchases/new?supplier=${s.id}`} className="grid h-11 place-items-center bg-accent px-5 text-sm font-medium text-ink">নতুন ক্রয়</Link>
      </div>
      <p className="text-sm text-muted">{s.phone ? toBn(s.phone) : "ফোন নেই"}{s.address ? ` · ${s.address}` : ""}{s.note ? ` · ${s.note}` : ""}</p>
      {sp.error && <p role="alert" className="mt-4 border border-danger bg-red-50 p-3 text-sm text-danger">{sp.error}</p>}
      {sp.ok && <p role="status" className="mt-4 border border-success bg-green-50 p-3 text-sm text-success">সংরক্ষণ হয়েছে।</p>}

      <div className="mt-5 grid gap-6 lg:grid-cols-[2fr_1fr]">
        <section>
          <div className="border border-stone bg-surface p-4">
            <p className="text-3xl font-semibold">{taka(Math.abs(payable))}</p>
            <p className="text-sm text-muted">{payable < 0 ? "অগ্রিম / ফেরতযোগ্য" : "বর্তমান পাওনা"}</p>
          </div>
          <h2 className="mt-6 font-medium">ক্রয়সমূহ</h2>
          <ul className="mt-3 space-y-3">
            {(purchases ?? []).length === 0 && <li className="border border-stone bg-surface p-4 text-sm text-muted">এখনো কোনো ক্রয় নেই।</li>}
            {(purchases ?? []).map((p) => (
              <li key={p.id} className={`border border-stone bg-surface p-4 text-sm ${p.status === "cancelled" ? "opacity-60" : ""}`}>
                <div className="flex justify-between"><span className="font-medium">{toBn(new Date(p.purchase_date).toLocaleDateString("en-GB"))}{p.status === "cancelled" && " · বাতিল"}</span><span className="font-semibold">{taka(p.total)}</span></div>
                <ul className="mt-2 text-muted">
                  {p.purchase_items.map((i, k) => {
                    const pr = i.products as unknown as { name: string } | null;
                    return <li key={k}>{pr?.name} × {toBn(i.quantity)} @ {taka(i.cost_price)}</li>;
                  })}
                </ul>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-muted">পরিশোধ {taka(p.paid_amount)}</span>
                  {p.status === "active" && (
                    <form action={cancelPurchase}><input type="hidden" name="supplier_id" value={s.id} /><input type="hidden" name="purchase_id" value={p.id} />
                      <button className="h-11 px-3 text-danger hover:underline">ক্রয় বাতিল</button></form>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>

        <aside className="space-y-6">
          <div className="border border-stone bg-surface p-4">
            <h2 className="font-medium">সাপ্লায়ারকে পেমেন্ট</h2>
            {payable <= 0 ? <p className="mt-2 text-sm text-muted">কোনো পাওনা নেই।</p> : (
              <form action={paySupplier} className="mt-3 space-y-3">
                <input type="hidden" name="supplier_id" value={s.id} />
                <input name="amount" type="number" min={1} max={payable} step="any" required placeholder="টাকার পরিমাণ" className={field} />
                <select name="method" className={field}><option value="cash">ক্যাশ</option><option value="bkash">বিকাশ</option><option value="bank">ব্যাংক</option></select>
                <input name="note" placeholder="নোট (ঐচ্ছিক)" className={field} />
                <button className="h-12 w-full bg-accent font-medium text-ink transition hover:brightness-110">পেমেন্ট সংরক্ষণ করুন</button>
              </form>
            )}
          </div>
          <div className="border border-stone bg-surface p-4 text-sm">
            <h2 className="font-medium">পেমেন্টের ইতিহাস</h2>
            <ul className="mt-2 divide-y divide-stone">
              {(pays ?? []).length === 0 && <li className="py-2 text-muted">কোনো পেমেন্ট নেই।</li>}
              {(pays ?? []).map((p) => (
                <li key={p.id} className="flex justify-between py-2"><span className="text-muted">{toBn(new Date(p.created_at).toLocaleDateString("en-GB"))}{p.note ? ` · ${p.note}` : ""}</span><span>{taka(p.amount)}</span></li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </>
  );
}
