import Link from "next/link";
import { requireStaff, STATUS_LABEL, STATUS_STYLE } from "@/lib/admin";
import { taka, toBn } from "@/lib/format";

export const dynamic = "force-dynamic";

type SP = { q?: string; status?: string; from?: string; to?: string };

export default async function Orders({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const { supabase } = await requireStaff();

  let q = supabase.from("orders").select("id,order_no,customer_name,phone,total,status,source,created_at").order("created_at", { ascending: false }).limit(100);
  if (sp.status) q = q.eq("status", sp.status);
  if (sp.from) q = q.gte("created_at", sp.from);
  if (sp.to) q = q.lte("created_at", `${sp.to}T23:59:59`);
  if (sp.q) {
    const t = sp.q.replace(/[,()%]/g, "").trim();
    if (t) q = q.or(`order_no.ilike.%${t}%,phone.ilike.%${t}%,customer_name.ilike.%${t}%`);
  }
  const { data: orders } = await q;
  const input = "h-11 border border-stone bg-surface px-3 text-sm";

  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">অর্ডার</h1>
        <Link href="/admin/sales/new" className="grid h-11 place-items-center bg-accent px-5 text-sm font-medium text-ink">নতুন বিক্রি</Link>
      </div>
      <form className="mt-5 flex flex-wrap gap-2">
        <input name="q" defaultValue={sp.q} placeholder="অর্ডার নম্বর, ফোন বা নাম" className={`${input} w-full sm:w-64`} />
        <select name="status" defaultValue={sp.status ?? ""} className={input}>
          <option value="">সব অবস্থা</option>
          {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <input type="date" name="from" defaultValue={sp.from} aria-label="শুরুর তারিখ" className={input} />
        <input type="date" name="to" defaultValue={sp.to} aria-label="শেষ তারিখ" className={input} />
        <button className="h-11 bg-ink px-5 text-sm text-paper">খুঁজুন</button>
      </form>

      {/* desktop table / mobile cards */}
      <div className="mt-5 hidden border border-stone bg-surface md:block">
        <table className="w-full text-sm">
          <thead className="border-b border-stone text-left text-muted"><tr>
            <th className="p-3 font-medium">অর্ডার</th><th className="p-3 font-medium">কাস্টমার</th><th className="p-3 font-medium">তারিখ</th>
            <th className="p-3 font-medium">মোট</th><th className="p-3 font-medium">অবস্থা</th></tr></thead>
          <tbody className="divide-y divide-stone">
            {(orders ?? []).map((o) => (
              <tr key={o.id} className="transition hover:bg-paper">
                <td className="p-3"><Link href={`/admin/orders/${o.id}`} className="font-medium text-accent">{toBn(o.order_no)}</Link>{o.source === "manual" && <span className="ml-2 text-xs text-muted">কাউন্টার</span>}</td>
                <td className="p-3">{o.customer_name}<p className="text-xs text-muted">{toBn(o.phone)}</p></td>
                <td className="p-3">{toBn(new Date(o.created_at).toLocaleDateString("en-GB"))}</td>
                <td className="p-3">{taka(o.total)}</td>
                <td className="p-3"><span className={`px-2 py-0.5 text-xs ${STATUS_STYLE[o.status]}`}>{STATUS_LABEL[o.status]}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="mt-5 space-y-3 md:hidden">
        {(orders ?? []).map((o) => (
          <li key={o.id}>
            <Link href={`/admin/orders/${o.id}`} className="block border border-stone bg-surface p-4">
              <div className="flex justify-between"><span className="font-medium">{toBn(o.order_no)}</span><span className={`px-2 py-0.5 text-xs ${STATUS_STYLE[o.status]}`}>{STATUS_LABEL[o.status]}</span></div>
              <p className="mt-1 text-sm">{o.customer_name} · {toBn(o.phone)}</p>
              <p className="mt-1 text-sm text-muted">{taka(o.total)}</p>
            </Link>
          </li>
        ))}
      </ul>
      {(orders ?? []).length === 0 && <p className="mt-8 text-muted">কোনো অর্ডার পাওয়া যায়নি। ফিল্টার বদলে আবার চেষ্টা করুন।</p>}
    </>
  );
}
