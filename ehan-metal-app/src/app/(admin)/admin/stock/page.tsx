import { requireStaff } from "@/lib/admin";
import { toBn } from "@/lib/format";
import { adjust } from "./actions";

export const dynamic = "force-dynamic";

const REASON: Record<string, string> = {
  purchase: "ক্রয়", sale: "বিক্রি", damage: "নষ্ট / ক্ষতি", correction: "সংশোধন", cancel: "অর্ডার বাতিল", purchase_cancel: "ক্রয় বাতিল",
};

export default async function Stock({ searchParams }: { searchParams: Promise<{ error?: string; ok?: string }> }) {
  const sp = await searchParams;
  const { supabase } = await requireStaff();
  const [{ data: products }, { data: moves }, { data: th }] = await Promise.all([
    supabase.from("products").select("id,name,sku,stock").order("stock").order("name"),
    supabase.from("inventory_movements").select("id,change,reason,created_at,products(name)").order("created_at", { ascending: false }).limit(25),
    supabase.from("settings").select("value").eq("key", "low_stock_threshold").maybeSingle(),
  ]);
  const threshold = Number(th?.value ?? 5);
  const field = "h-11 border border-stone bg-surface px-2 text-sm";

  return (
    <>
      <h1 className="text-2xl font-semibold">স্টক</h1>
      {sp.error && <p role="alert" className="mt-4 border border-danger bg-red-50 p-3 text-sm text-danger">{sp.error}</p>}
      {sp.ok && <p role="status" className="mt-4 border border-success bg-green-50 p-3 text-sm text-success">স্টক আপডেট হয়েছে।</p>}

      <ul className="mt-5 divide-y divide-stone border border-stone bg-surface">
        {(products ?? []).map((p) => (
          <li key={p.id} className="flex flex-wrap items-center gap-3 p-3">
            <div className="min-w-48 flex-1">
              <p className="font-medium">{p.name}</p>
              <p className="text-xs text-muted">{p.sku}</p>
            </div>
            <span className={`w-24 text-sm font-medium ${p.stock === 0 ? "text-danger" : p.stock <= threshold ? "text-warning" : "text-success"}`}>
              {p.stock === 0 ? "স্টক শেষ" : `${toBn(p.stock)} টি`}
            </span>
            <form action={adjust} className="flex flex-wrap items-center gap-2">
              <input type="hidden" name="id" value={p.id} />
              <input name="change" type="number" required placeholder="+১০ বা −২" aria-label="পরিবর্তন" className={`${field} w-24`} />
              <select name="reason" className={field} aria-label="কারণ">
                <option value="purchase">ক্রয়</option><option value="damage">নষ্ট / ক্ষতি</option><option value="correction">সংশোধন</option>
              </select>
              <button className="h-11 bg-ink px-4 text-sm text-paper transition hover:bg-ink-soft">আপডেট</button>
            </form>
          </li>
        ))}
      </ul>

      <h2 className="mt-10 font-medium">সাম্প্রতিক স্টক পরিবর্তন</h2>
      <ul className="mt-3 divide-y divide-stone border border-stone bg-surface text-sm">
        {(moves ?? []).length === 0 && <li className="p-4 text-muted">এখনো কোনো পরিবর্তন নেই।</li>}
        {(moves ?? []).map((m) => {
          const prod = m.products as unknown as { name: string } | null;
          return (
            <li key={m.id} className="flex justify-between gap-3 p-3">
              <span>{prod?.name} <span className="text-muted">· {REASON[m.reason]}</span></span>
              <span className="text-right"><span className={m.change > 0 ? "text-success" : "text-danger"}>{m.change > 0 ? "+" : "−"}{toBn(Math.abs(m.change))}</span>
                <span className="ml-3 text-xs text-muted">{toBn(new Date(m.created_at).toLocaleString("en-GB"))}</span></span>
            </li>
          );
        })}
      </ul>
    </>
  );
}
