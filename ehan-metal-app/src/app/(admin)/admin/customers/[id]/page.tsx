import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/admin";
import { taka, toBn } from "@/lib/format";
import { receivePayment } from "../actions";

export const dynamic = "force-dynamic";

type Entry = { at: string; label: string; href?: string; debit: number; credit: number };

export default async function CustomerDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; ok?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase } = await requireStaff();

  const [{ data: c }, { data: bal }, { data: orders }, { data: pays }, { data: ob }] = await Promise.all([
    supabase.from("customers").select("*").eq("id", id).maybeSingle(),
    supabase.from("customer_balances").select("due").eq("customer_id", id).maybeSingle(),
    supabase.from("orders").select("id,order_no,total,status,created_at").eq("customer_id", id).neq("status", "cancelled"),
    supabase.from("payments").select("id,amount,method,note,created_at,order_id").eq("customer_id", id),
    supabase.from("opening_balances").select("amount,as_of_date").eq("party_type", "customer").eq("party_id", id),
  ]);
  if (!c) notFound();

  const entries: Entry[] = [
    ...(ob ?? []).map((o) => ({ at: o.as_of_date, label: "পূর্বের বাকি (ওপেনিং ব্যালেন্স)", debit: Number(o.amount), credit: 0 })),
    ...(orders ?? []).map((o) => ({ at: o.created_at, label: `বিক্রি ${o.order_no}`, href: `/admin/orders/${o.id}`, debit: Number(o.total), credit: 0 })),
    ...(pays ?? []).map((p) => ({ at: p.created_at, label: `পেমেন্ট (${{ cash: "ক্যাশ", bkash: "বিকাশ", bank: "ব্যাংক" }[p.method as string] ?? p.method})${p.note ? ` — ${p.note}` : ""}`, debit: 0, credit: Number(p.amount) })),
  ].sort((a, b) => a.at.localeCompare(b.at));
  let running = 0;
  const ledger = entries.map((e) => ({ ...e, balance: (running += e.debit - e.credit) }));
  const due = Number(bal?.due ?? 0);
  const field = "h-11 border border-stone bg-surface px-3 text-sm";

  return (
    <>
      <Link href="/admin/customers" className="text-sm text-muted hover:text-ink">← সব কাস্টমার</Link>
      <h1 className="mt-2 text-2xl font-semibold">{c.name}</h1>
      <p className="text-sm text-muted">{c.phone ? toBn(c.phone) : "ফোন নেই"}{c.address ? ` · ${c.address}` : ""}{c.due_limit != null ? ` · সীমা ${taka(c.due_limit)}` : ""}</p>

      {sp.error && <p role="alert" className="mt-4 border border-danger bg-red-50 p-3 text-sm text-danger">{sp.error}</p>}
      {sp.ok && <p role="status" className="mt-4 border border-success bg-green-50 p-3 text-sm text-success">পেমেন্ট সংরক্ষণ হয়েছে।</p>}

      <div className="mt-5 grid gap-6 lg:grid-cols-[2fr_1fr]">
        <section>
          <div className="border border-stone bg-surface p-4"><p className="text-3xl font-semibold">{taka(due)}</p><p className="text-sm text-muted">বর্তমান বাকি</p></div>
          <h2 className="mt-6 font-medium">হিসাবের খাতা</h2>
          <ul className="mt-3 divide-y divide-stone border border-stone bg-surface text-sm">
            {ledger.length === 0 && <li className="p-4 text-muted">এখনো কোনো লেনদেন নেই।</li>}
            {ledger.map((e, k) => (
              <li key={k} className="flex flex-wrap items-center justify-between gap-2 p-3">
                <div>
                  {e.href ? <Link href={e.href} className="font-medium text-accent">{e.label}</Link> : <p className="font-medium">{e.label}</p>}
                  <p className="text-xs text-muted">{toBn(new Date(e.at).toLocaleDateString("en-GB"))}</p>
                </div>
                <div className="text-right">
                  <p className={e.credit ? "text-success" : ""}>{e.credit ? `− ${taka(e.credit)}` : `+ ${taka(e.debit)}`}</p>
                  <p className="text-xs text-muted">বাকি {taka(e.balance)}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <aside className="h-fit border border-stone bg-surface p-4">
          <h2 className="font-medium">পেমেন্ট গ্রহণ</h2>
          {due <= 0 ? <p className="mt-2 text-sm text-muted">কোনো বাকি নেই।</p> : (
            <form action={receivePayment} className="mt-3 space-y-3">
              <input type="hidden" name="customer_id" value={c.id} />
              <input name="amount" type="number" min={1} max={due} step="any" required placeholder="টাকার পরিমাণ" className={`${field} w-full`} />
              <select name="method" className={`${field} w-full`}><option value="cash">ক্যাশ</option><option value="bkash">বিকাশ</option><option value="bank">ব্যাংক</option></select>
              <select name="order_id" className={`${field} w-full`}>
                <option value="">নির্দিষ্ট মেমো নয় (মোট বাকি কমবে)</option>
                {(orders ?? []).map((o) => <option key={o.id} value={o.id}>{o.order_no} — {taka(o.total)}</option>)}
              </select>
              <input name="note" placeholder="নোট (ঐচ্ছিক)" className={`${field} w-full`} />
              <button className="h-12 w-full bg-accent font-medium text-ink transition hover:brightness-110">পেমেন্ট সংরক্ষণ করুন</button>
            </form>
          )}
          {c.phone && (
            <div className="mt-4 flex gap-2 text-sm">
              <a href={`tel:${c.phone}`} className="grid h-11 flex-1 place-items-center border border-stone">কল</a>
              <a href={`https://wa.me/88${c.phone.replace(/\D/g, "").replace(/^88/, "")}`} className="grid h-11 flex-1 place-items-center border border-stone">WhatsApp</a>
            </div>
          )}
        </aside>
      </div>
    </>
  );
}
