import Link from "next/link";
import { requireStaff, STATUS_LABEL, STATUS_STYLE } from "@/lib/admin";
import { taka, toBn } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const { supabase, role } = await requireStaff();
  const now = new Date();
  const startDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
  const startMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

  const [today, fresh, month, settings, recent] = await Promise.all([
    supabase.from("orders").select("id", { count: "exact", head: true }).gte("created_at", startDay).neq("status", "cancelled"),
    supabase.from("orders").select("id", { count: "exact", head: true }).eq("status", "new"),
    supabase.from("orders").select("total").gte("created_at", startMonth).neq("status", "cancelled"),
    supabase.from("settings").select("value").eq("key", "low_stock_threshold").maybeSingle(),
    supabase.from("orders").select("id,order_no,customer_name,total,status,source,created_at").order("created_at", { ascending: false }).limit(8),
  ]);
  const threshold = Number(settings.data?.value ?? 5);
  const { data: low } = await supabase.from("products").select("id,name,stock").eq("is_active", true).lte("stock", threshold).order("stock").limit(8);
  const sales = (month.data ?? []).reduce((n, o) => n + Number(o.total), 0);

  const cards: [string, string][] = [
    ["আজকের অর্ডার", toBn(today.count ?? 0)],
    ["নতুন অর্ডার", toBn(fresh.count ?? 0)],
    ["এই মাসের বিক্রি", taka(sales)],
    ["কম স্টক", toBn(low?.length ?? 0)],
  ];

  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">ড্যাশবোর্ড</h1>
        <Link href="/admin/sales/new" className="grid h-11 place-items-center bg-accent px-5 text-sm font-medium text-ink">নতুন বিক্রি</Link>
      </div>
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map(([label, value]) => (
          <div key={label} className="rounded-lg border border-stone bg-surface p-4">
            <p className="text-2xl font-semibold">{value}</p>
            <p className="text-sm text-muted">{label}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-[2fr_1fr]">
        <section>
          <div className="flex items-center justify-between"><h2 className="font-medium">সাম্প্রতিক অর্ডার</h2><Link href="/admin/orders" className="text-sm text-accent">সব দেখুন</Link></div>
          <ul className="mt-3 divide-y divide-stone border border-stone bg-surface">
            {(recent.data ?? []).length === 0 && <li className="p-4 text-sm text-muted">এখনো কোনো অর্ডার আসেনি। নতুন অর্ডার এলে এখানে দেখা যাবে।</li>}
            {(recent.data ?? []).map((o) => (
              <li key={o.id}>
                <Link href={`/admin/orders/${o.id}`} className="flex items-center justify-between gap-3 p-3 transition hover:bg-paper">
                  <div><p className="font-medium">{toBn(o.order_no)}</p><p className="text-sm text-muted">{o.customer_name}</p></div>
                  <div className="text-right"><p>{taka(o.total)}</p>
                    <span className={`inline-block px-2 py-0.5 text-xs ${STATUS_STYLE[o.status]}`}>{STATUS_LABEL[o.status]}</span></div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <div className="flex items-center justify-between"><h2 className="font-medium">কম স্টক</h2><Link href="/admin/stock" className="text-sm text-accent">স্টক পেজ</Link></div>
          <ul className="mt-3 divide-y divide-stone border border-stone bg-surface">
            {(low ?? []).length === 0 && <li className="p-4 text-sm text-muted">সব পণ্যের স্টক যথেষ্ট আছে।</li>}
            {(low ?? []).map((p) => (
              <li key={p.id} className="flex justify-between p-3 text-sm"><span>{p.name}</span>
                <span className={p.stock === 0 ? "text-danger" : "text-warning"}>{p.stock === 0 ? "স্টক শেষ" : `${toBn(p.stock)} টি`}</span></li>
            ))}
          </ul>
        </section>
      </div>
      {role === "owner" && <p className="mt-8 text-xs text-muted">আপনি মালিক হিসেবে সাইন ইন করেছেন।</p>}
    </>
  );
}
