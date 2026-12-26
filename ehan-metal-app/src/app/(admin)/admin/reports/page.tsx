import Link from "next/link";
import { requireStaff } from "@/lib/admin";
import { buildReport, bdToday } from "@/lib/reports";
import { taka, toBn } from "@/lib/format";
import { PrintButton } from "@/components/PrintButton";

export const dynamic = "force-dynamic";

const valid = (d?: string) => (d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : undefined);

function presets() {
  const today = bdToday();
  const [y, m] = today.split("-").map(Number);
  const monthStart = `${y}-${String(m).padStart(2, "0")}-01`;
  const lastEnd = new Date(Date.UTC(y, m - 1, 0)).toISOString().slice(0, 10);
  const lastStart = `${lastEnd.slice(0, 7)}-01`;
  const yesterday = new Date(Date.parse(`${today}T00:00:00Z`) - 86400000).toISOString().slice(0, 10);
  return [
    { label: "আজ", from: today, to: today },
    { label: "গতকাল", from: yesterday, to: yesterday },
    { label: "এই মাস", from: monthStart, to: today },
    { label: "গত মাস", from: lastStart, to: lastEnd },
  ];
}

export default async function Reports({ searchParams }: { searchParams: Promise<{ from?: string; to?: string }> }) {
  const sp = await searchParams;
  const { supabase } = await requireStaff(true);
  const from = valid(sp.from) ?? bdToday();
  let to = valid(sp.to) ?? from;
  if (to < from) to = from;

  const [r, dues, payables] = await Promise.all([
    buildReport(supabase, from, to),
    supabase.from("customer_balances").select("customer_id,name,phone,due").gt("due", 0).order("due", { ascending: false }).limit(20),
    supabase.from("supplier_balances").select("supplier_id,name,payable").gt("payable", 0).order("payable", { ascending: false }).limit(20),
  ]);
  const f = r.figures;
  const max = Math.max(1, ...r.days.map((d) => d.total));
  const range = from === to ? toBn(new Date(from).toLocaleDateString("en-GB")) : `${toBn(new Date(from).toLocaleDateString("en-GB"))} – ${toBn(new Date(to).toLocaleDateString("en-GB"))}`;

  const cards: [string, string, string?][] = [
    ["মোট বিক্রি", taka(f.sales), `${toBn(f.orderCount)}টি অর্ডার`],
    ["নগদ আয়", taka(f.cashIn), "পেমেন্ট + ডেলিভারি হওয়া COD"],
    ["নতুন বাকি", taka(f.dueCreated), "কাউন্টার বিক্রিতে"],
    ["বাকি আদায়", taka(f.duesCollected)],
    ["ক্রয়", taka(f.purchaseTotal), `সাপ্লায়ারকে দেওয়া ${taka(f.supplierPaid)}`],
    ["খরচ", taka(f.expenseTotal)],
    ["আনুমানিক লাভ (খরচের আগে)", taka(f.grossProfit), `বিক্রি − ক্রয়মূল্য − ডেলিভারি চার্জ`],
    ["আনুমানিক নিট লাভ", taka(f.netProfit), "লাভ − খরচ"],
  ];

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">রিপোর্ট <span className="text-base font-normal text-muted">· {range}</span></h1>
        <div className="flex gap-2 print:hidden">
          <a href={`/admin/reports/csv?from=${from}&to=${to}`} className="grid h-11 place-items-center border border-ink px-5 text-sm transition hover:bg-ink hover:text-paper">CSV ডাউনলোড</a>
          <PrintButton />
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-end gap-2 print:hidden">
        {presets().map((p) => (
          <Link key={p.label} href={`/admin/reports?from=${p.from}&to=${p.to}`}
            className={`grid h-11 place-items-center border px-4 text-sm ${p.from === from && p.to === to ? "border-accent text-accent" : "border-stone"}`}>{p.label}</Link>
        ))}
        <form className="flex flex-wrap items-end gap-2">
          <label className="text-xs text-muted">শুরু<input type="date" name="from" defaultValue={from} className="mt-1 block h-11 border border-stone bg-surface px-2 text-sm text-ink" /></label>
          <label className="text-xs text-muted">শেষ<input type="date" name="to" defaultValue={to} className="mt-1 block h-11 border border-stone bg-surface px-2 text-sm text-ink" /></label>
          <button className="h-11 bg-ink px-5 text-sm text-paper">দেখুন</button>
        </form>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map(([label, value, sub]) => (
          <div key={label} className="border border-stone bg-surface p-4">
            <p className="text-xl font-semibold">{value}</p>
            <p className="text-sm">{label}</p>
            {sub && <p className="mt-1 text-xs text-muted">{sub}</p>}
          </div>
        ))}
      </div>

      {r.days.length > 1 && (
        <section className="mt-8 border border-stone bg-surface p-4">
          <h2 className="font-medium">দিনভিত্তিক বিক্রি</h2>
          <div className="mt-4 flex h-48 items-end gap-1 overflow-x-auto">
            {r.days.map((d) => (
              <div key={d.day} className="flex h-full min-w-4 flex-1 flex-col justify-end" title={`${d.day}: ${taka(d.total)}`}>
                <div className="bg-accent transition-all" style={{ height: `${(d.total / max) * 100}%`, minHeight: d.total ? 2 : 0 }} />
                <p className="mt-1 text-center text-[10px] text-muted">{toBn(d.day.slice(8))}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="border border-stone bg-surface p-4">
          <h2 className="font-medium">সেরা পণ্য</h2>
          <table className="mt-3 w-full text-sm">
            <thead className="text-left text-muted"><tr><th className="py-1 font-medium">পণ্য</th><th className="py-1 text-right font-medium">পরিমাণ</th><th className="py-1 text-right font-medium">বিক্রি</th></tr></thead>
            <tbody className="divide-y divide-stone">
              {r.topProducts.length === 0 && <tr><td colSpan={3} className="py-3 text-muted">এই সময়ে কোনো বিক্রি নেই।</td></tr>}
              {r.topProducts.map((p) => <tr key={p.name}><td className="py-2">{p.name}</td><td className="py-2 text-right">{toBn(p.qty)}</td><td className="py-2 text-right">{taka(p.total)}</td></tr>)}
            </tbody>
          </table>
        </section>
        <section className="border border-stone bg-surface p-4">
          <h2 className="font-medium">ক্যাটাগরি অনুযায়ী বিক্রি</h2>
          <ul className="mt-3 space-y-3 text-sm">
            {r.byCategory.length === 0 && <li className="text-muted">এই সময়ে কোনো বিক্রি নেই।</li>}
            {r.byCategory.map((c) => (
              <li key={c.name}>
                <div className="flex justify-between"><span>{c.name}</span><span>{taka(c.total)}</span></div>
                <div className="mt-1 h-2 bg-stone/60"><div className="h-2 bg-accent" style={{ width: `${(c.total / Math.max(1, f.sales - f.deliveryCharges + f.discount)) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <section className="border border-stone bg-surface p-4 text-sm">
          <h2 className="font-medium">বাকির রিপোর্ট</h2>
          <ul className="mt-3 divide-y divide-stone">
            {(dues.data ?? []).length === 0 && <li className="py-2 text-muted">কোনো বাকি নেই।</li>}
            {(dues.data ?? []).map((d) => <li key={d.customer_id} className="flex justify-between py-2"><Link href={`/admin/customers/${d.customer_id}`} className="hover:text-accent">{d.name}</Link><span className="text-warning">{taka(d.due)}</span></li>)}
          </ul>
        </section>
        <section className="border border-stone bg-surface p-4 text-sm">
          <h2 className="font-medium">সাপ্লায়ার পাওনা</h2>
          <ul className="mt-3 divide-y divide-stone">
            {(payables.data ?? []).length === 0 && <li className="py-2 text-muted">কোনো পাওনা নেই।</li>}
            {(payables.data ?? []).map((d) => <li key={d.supplier_id} className="flex justify-between py-2"><Link href={`/admin/suppliers/${d.supplier_id}`} className="hover:text-accent">{d.name}</Link><span>{taka(d.payable)}</span></li>)}
          </ul>
        </section>
        <section className="border border-stone bg-surface p-4 text-sm">
          <h2 className="font-medium">কম স্টক</h2>
          <ul className="mt-3 divide-y divide-stone">
            {r.lowStock.length === 0 && <li className="py-2 text-muted">সব পণ্যের স্টক যথেষ্ট।</li>}
            {r.lowStock.map((p) => <li key={p.name} className="flex justify-between py-2"><span>{p.name}</span><span className={p.stock === 0 ? "text-danger" : "text-warning"}>{p.stock === 0 ? "স্টক শেষ" : `${toBn(p.stock)} টি`}</span></li>)}
          </ul>
        </section>
      </div>

      <p className="mt-6 text-xs text-muted">লাভ আনুমানিক: প্রতিটি বিক্রির সময় সংরক্ষিত ক্রয়মূল্য ব্যবহার করা হয়েছে। যে পণ্যের ক্রয়মূল্য ০ বসানো, তার লাভ বেশি দেখাবে।</p>
    </>
  );
}
