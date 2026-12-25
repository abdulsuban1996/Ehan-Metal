import Link from "next/link";
import { requireStaff } from "@/lib/admin";
import { taka, toBn } from "@/lib/format";
import { addCustomer } from "./actions";

export const dynamic = "force-dynamic";

export default async function Customers({ searchParams }: { searchParams: Promise<{ q?: string; due?: string; error?: string; ok?: string }> }) {
  const sp = await searchParams;
  const { supabase } = await requireStaff();

  let q = supabase.from("customer_balances").select("customer_id,name,phone,due").order("due", { ascending: false }).limit(300);
  if (sp.due) q = q.gt("due", 0);
  if (sp.q) {
    const t = sp.q.replace(/[,()%]/g, "").trim();
    if (t) q = q.or(`name.ilike.%${t}%,phone.ilike.%${t}%`);
  }
  const { data: rows } = await q;
  const totalDue = (rows ?? []).reduce((n, r) => n + Math.max(0, Number(r.due)), 0);
  const input = "h-11 border border-stone bg-surface px-3 text-sm";

  return (
    <>
      <h1 className="text-2xl font-semibold">কাস্টমার ও বাকি</h1>
      {sp.error && <p role="alert" className="mt-4 border border-danger bg-red-50 p-3 text-sm text-danger">{sp.error}</p>}
      {sp.ok && <p role="status" className="mt-4 border border-success bg-green-50 p-3 text-sm text-success">কাস্টমার যোগ হয়েছে।</p>}

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div className="border border-stone bg-surface p-4"><p className="text-2xl font-semibold">{taka(totalDue)}</p><p className="text-sm text-muted">মোট বাকি ({sp.due ? "বাকিদার" : "তালিকা অনুযায়ী"})</p></div>
        <div className="border border-stone bg-surface p-4"><p className="text-2xl font-semibold">{toBn(rows?.length ?? 0)}</p><p className="text-sm text-muted">কাস্টমার</p></div>
      </div>

      <form className="mt-5 flex flex-wrap gap-2">
        <input name="q" defaultValue={sp.q} placeholder="নাম বা ফোন" className={`${input} w-full sm:w-64`} />
        <label className="flex h-11 items-center gap-2 text-sm"><input type="checkbox" name="due" value="1" defaultChecked={!!sp.due} className="h-5 w-5" /> শুধু বাকিদার</label>
        <button className="h-11 bg-ink px-5 text-sm text-paper">খুঁজুন</button>
      </form>

      <ul className="mt-4 divide-y divide-stone border border-stone bg-surface">
        {(rows ?? []).length === 0 && <li className="p-4 text-sm text-muted">কোনো কাস্টমার পাওয়া যায়নি।</li>}
        {(rows ?? []).map((c) => (
          <li key={c.customer_id} className="flex flex-wrap items-center justify-between gap-3 p-3">
            <Link href={`/admin/customers/${c.customer_id}`} className="min-w-48 flex-1 transition hover:text-accent">
              <p className="font-medium">{c.name}</p><p className="text-xs text-muted">{c.phone ? toBn(c.phone) : "ফোন নেই"}</p>
            </Link>
            <p className={`font-medium ${Number(c.due) > 0 ? "text-warning" : "text-muted"}`}>{Number(c.due) > 0 ? `বাকি ${taka(c.due)}` : "বাকি নেই"}</p>
            {c.phone && Number(c.due) > 0 && (
              <span className="flex gap-2 text-sm">
                <a href={`tel:${c.phone}`} className="grid h-11 place-items-center border border-stone px-3">কল</a>
                <a href={`https://wa.me/88${c.phone.replace(/\D/g, "").replace(/^88/, "")}`} className="grid h-11 place-items-center border border-stone px-3">WhatsApp</a>
              </span>
            )}
          </li>
        ))}
      </ul>

      <details className="mt-8 border border-stone bg-surface p-4">
        <summary className="cursor-pointer font-medium">নতুন কাস্টমার যোগ করুন</summary>
        <form action={addCustomer} className="mt-4 grid gap-3 sm:grid-cols-2">
          <input name="name" required placeholder="নাম" className={input} />
          <input name="phone" placeholder="ফোন" inputMode="tel" className={input} />
          <input name="address" placeholder="ঠিকানা" className={input} />
          <input name="due_limit" type="number" min={0} placeholder="বাকির সীমা (ঐচ্ছিক)" className={input} />
          <button className="h-11 bg-accent px-6 font-medium text-ink sm:col-span-2 sm:w-fit">কাস্টমার যোগ করুন</button>
        </form>
      </details>
    </>
  );
}
