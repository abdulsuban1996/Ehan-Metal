import { requireStaff } from "@/lib/admin";
import { taka, toBn } from "@/lib/format";
import { addExpense, deleteExpense } from "./actions";

export const dynamic = "force-dynamic";
const CATS = ["ভাড়া", "বেতন", "বিদ্যুৎ ও ইউটিলিটি", "পরিবহন", "মার্কেটিং", "অন্যান্য"];

export default async function Expenses({ searchParams }: { searchParams: Promise<{ error?: string; ok?: string }> }) {
  const sp = await searchParams;
  const { supabase } = await requireStaff(true);
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10);
  const { data: rows } = await supabase.from("expenses").select("id,title,amount,category,expense_date").order("expense_date", { ascending: false }).limit(100);
  const month = (rows ?? []).filter((r) => r.expense_date >= monthStart).reduce((n, r) => n + Number(r.amount), 0);
  const input = "h-11 border border-stone bg-surface px-3 text-sm";

  return (
    <>
      <h1 className="text-2xl font-semibold">খরচ</h1>
      {sp.error && <p role="alert" className="mt-4 border border-danger bg-red-50 p-3 text-sm text-danger">{sp.error}</p>}
      {sp.ok && <p role="status" className="mt-4 border border-success bg-green-50 p-3 text-sm text-success">খরচ যোগ হয়েছে।</p>}
      <div className="mt-5 border border-stone bg-surface p-4"><p className="text-2xl font-semibold">{taka(month)}</p><p className="text-sm text-muted">এই মাসের খরচ</p></div>

      <form action={addExpense} className="mt-5 flex flex-wrap gap-2 border border-stone bg-surface p-4">
        <input name="title" required placeholder="বিবরণ" className={`${input} flex-1 min-w-44`} />
        <input name="amount" type="number" min={1} step="any" required placeholder="টাকা" className={`${input} w-28`} />
        <select name="category" className={input}>{CATS.map((c) => <option key={c}>{c}</option>)}</select>
        <input name="date" type="date" defaultValue={new Date().toISOString().slice(0, 10)} className={input} />
        <button className="h-11 bg-accent px-6 font-medium text-ink">খরচ যোগ করুন</button>
      </form>

      <ul className="mt-4 divide-y divide-stone border border-stone bg-surface text-sm">
        {(rows ?? []).length === 0 && <li className="p-4 text-muted">এখনো কোনো খরচ নেই।</li>}
        {(rows ?? []).map((r) => (
          <li key={r.id} className="flex items-center justify-between gap-3 p-3">
            <div><p className="font-medium">{r.title}</p><p className="text-xs text-muted">{r.category} · {toBn(new Date(r.expense_date).toLocaleDateString("en-GB"))}</p></div>
            <div className="flex items-center gap-3"><span>{taka(r.amount)}</span>
              <form action={deleteExpense}><input type="hidden" name="id" value={r.id} /><button aria-label="মুছুন" className="h-11 w-11 text-danger">✕</button></form></div>
          </li>
        ))}
      </ul>
    </>
  );
}
