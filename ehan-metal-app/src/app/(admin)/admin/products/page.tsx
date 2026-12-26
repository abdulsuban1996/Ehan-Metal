import Link from "next/link";
import { requireStaff } from "@/lib/admin";
import { taka, toBn } from "@/lib/format";
import { archiveProduct } from "./actions";

export const dynamic = "force-dynamic";

export default async function Products({ searchParams }: { searchParams: Promise<{ q?: string; show?: string }> }) {
  const sp = await searchParams;
  const { supabase } = await requireStaff(true);
  let q = supabase.from("products").select("id,name,sku,price,sale_price,stock,is_active,is_featured,product_images(url,sort_order),categories(name)").order("created_at", { ascending: false }).limit(200);
  if (sp.show !== "all") q = q.eq("is_active", true);
  if (sp.q) { const t = sp.q.replace(/[,()%]/g, "").trim(); if (t) q = q.or(`name.ilike.%${t}%,sku.ilike.%${t}%`); }
  const { data: rows } = await q;
  const input = "h-11 border border-stone bg-surface px-3 text-sm";

  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">প্রোডাক্ট</h1>
        <Link href="/admin/products/new" className="grid h-11 place-items-center bg-accent px-5 text-sm font-medium text-ink">প্রোডাক্ট যোগ করুন</Link>
      </div>
      <form className="mt-5 flex flex-wrap gap-2">
        <input name="q" defaultValue={sp.q} placeholder="নাম বা SKU" className={`${input} w-full sm:w-64`} />
        <label className="flex h-11 items-center gap-2 text-sm"><input type="checkbox" name="show" value="all" defaultChecked={sp.show === "all"} className="h-5 w-5" /> বন্ধ পণ্যও দেখান</label>
        <button className="h-11 bg-ink px-5 text-sm text-paper">খুঁজুন</button>
      </form>
      <ul className="mt-4 divide-y divide-stone border border-stone bg-surface">
        {(rows ?? []).length === 0 && <li className="p-4 text-sm text-muted">কোনো প্রোডাক্ট পাওয়া যায়নি।</li>}
        {(rows ?? []).map((p) => {
          const img = [...(p.product_images ?? [])].sort((a, b) => a.sort_order - b.sort_order)[0]?.url;
          const cat = p.categories as unknown as { name: string } | null;
          return (
            <li key={p.id} className={`flex flex-wrap items-center gap-3 p-3 ${p.is_active ? "" : "opacity-60"}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {img ? <img src={img} alt="" className="h-14 w-14 shrink-0 object-cover" /> : <div className="grid h-14 w-14 shrink-0 place-items-center bg-stone/50 text-xs text-muted">ছবি নেই</div>}
              <Link href={`/admin/products/${p.id}`} className="min-w-44 flex-1 transition hover:text-accent">
                <p className="font-medium">{p.name}{p.is_featured && <span className="ml-2 bg-accent/15 px-1.5 text-xs text-accent">ফিচার্ড</span>}{!p.is_active && <span className="ml-2 text-xs text-muted">বন্ধ</span>}</p>
                <p className="text-xs text-muted">{cat?.name ?? "ক্যাটাগরি নেই"} · {p.sku}</p>
              </Link>
              <p className="text-sm">{p.sale_price != null ? <><span className="text-accent">{taka(p.sale_price)}</span> <s className="text-muted">{taka(p.price)}</s></> : taka(p.price)}</p>
              <p className={`w-20 text-sm ${p.stock === 0 ? "text-danger" : ""}`}>{p.stock === 0 ? "স্টক শেষ" : `${toBn(p.stock)} টি`}</p>
              <form action={archiveProduct}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="active" value={p.is_active ? "0" : "1"} />
                <button className="h-11 px-3 text-sm text-muted hover:text-ink">{p.is_active ? "বন্ধ করুন" : "চালু করুন"}</button></form>
            </li>
          );
        })}
      </ul>
    </>
  );
}
