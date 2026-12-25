import Link from "next/link";
import { requireStaff } from "@/lib/admin";
import { taka, toBn } from "@/lib/format";
import { addSupplier } from "./actions";

export const dynamic = "force-dynamic";

export default async function Suppliers({ searchParams }: { searchParams: Promise<{ error?: string; ok?: string }> }) {
  const sp = await searchParams;
  const { supabase } = await requireStaff(true);
  const [{ data: rows }, { data: sup }] = await Promise.all([
    supabase.from("supplier_balances").select("supplier_id,name,payable").order("payable", { ascending: false }),
    supabase.from("suppliers").select("id,phone"),
  ]);
  const phones = Object.fromEntries((sup ?? []).map((s) => [s.id, s.phone]));
  const total = (rows ?? []).reduce((n, r) => n + Math.max(0, Number(r.payable)), 0);
  const input = "h-11 border border-stone bg-surface px-3 text-sm";

  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">সাপ্লায়ার ও ক্রয়</h1>
        <Link href="/admin/purchases/new" className="grid h-11 place-items-center bg-accent px-5 text-sm font-medium text-ink">নতুন ক্রয়</Link>
      </div>
      {sp.error && <p role="alert" className="mt-4 border border-danger bg-red-50 p-3 text-sm text-danger">{sp.error}</p>}
      {sp.ok && <p role="status" className="mt-4 border border-success bg-green-50 p-3 text-sm text-success">সাপ্লায়ার যোগ হয়েছে।</p>}
      <div className="mt-5 border border-stone bg-surface p-4"><p className="text-2xl font-semibold">{taka(total)}</p><p className="text-sm text-muted">মোট পাওনা (সাপ্লায়ারদের)</p></div>

      <ul className="mt-4 divide-y divide-stone border border-stone bg-surface">
        {(rows ?? []).length === 0 && <li className="p-4 text-sm text-muted">এখনো কোনো সাপ্লায়ার নেই। নিচের ফর্ম থেকে যোগ করুন।</li>}
        {(rows ?? []).map((r) => (
          <li key={r.supplier_id}>
            <Link href={`/admin/suppliers/${r.supplier_id}`} className="flex items-center justify-between gap-3 p-3 transition hover:bg-paper">
              <div><p className="font-medium">{r.name}</p><p className="text-xs text-muted">{phones[r.supplier_id] ? toBn(phones[r.supplier_id]) : "ফোন নেই"}</p></div>
              <p className={Number(r.payable) > 0 ? "font-medium text-warning" : "text-muted"}>{Number(r.payable) > 0 ? `পাওনা ${taka(r.payable)}` : Number(r.payable) < 0 ? `অগ্রিম ${taka(-Number(r.payable))}` : "পাওনা নেই"}</p>
            </Link>
          </li>
        ))}
      </ul>

      <details className="mt-8 border border-stone bg-surface p-4">
        <summary className="cursor-pointer font-medium">নতুন সাপ্লায়ার যোগ করুন</summary>
        <form action={addSupplier} className="mt-4 grid gap-3 sm:grid-cols-2">
          <input name="name" required placeholder="নাম" className={input} />
          <input name="phone" placeholder="ফোন" inputMode="tel" className={input} />
          <input name="address" placeholder="ঠিকানা" className={input} />
          <input name="note" placeholder="কোন পণ্য সরবরাহ করে" className={input} />
          <button className="h-11 bg-accent px-6 font-medium text-ink sm:col-span-2 sm:w-fit">সাপ্লায়ার যোগ করুন</button>
        </form>
      </details>
    </>
  );
}
