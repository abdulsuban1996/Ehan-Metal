import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff, STATUS_LABEL, STATUS_STYLE, NEXT_STATUS } from "@/lib/admin";
import { taka, toBn } from "@/lib/format";
import { changeStatus, saveNote } from "../actions";

export const dynamic = "force-dynamic";

export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireStaff();
  const { data: o } = await supabase
    .from("orders")
    .select("*,order_items(name_snapshot,price_snapshot,quantity),order_status_log(status,created_at,changed_by)")
    .eq("id", id)
    .maybeSingle();
  if (!o) notFound();

  const log = [...o.order_status_log].sort((a, b) => a.created_at.localeCompare(b.created_at));
  const names: Record<string, string> = {};
  const ids = [...new Set(log.map((l) => l.changed_by).filter(Boolean))];
  if (ids.length) {
    const { data: ps } = await supabase.from("profiles").select("id,full_name").in("id", ids);
    ps?.forEach((p) => (names[p.id] = p.full_name || "স্টাফ"));
  }
  const next = NEXT_STATUS[o.status];
  const open = o.status !== "delivered" && o.status !== "cancelled";

  return (
    <>
      <Link href="/admin/orders" className="text-sm text-muted hover:text-ink">← সব অর্ডার</Link>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">{toBn(o.order_no)} <span className={`ml-2 px-2 py-0.5 align-middle text-xs ${STATUS_STYLE[o.status]}`}>{STATUS_LABEL[o.status]}</span></h1>
        <Link href={`/admin/orders/${o.id}/invoice`} target="_blank" className="grid h-11 place-items-center border border-ink px-5 text-sm transition hover:bg-ink hover:text-paper">ইনভয়েস প্রিন্ট</Link>
      </div>

      {open && (
        <div className="mt-5 flex flex-wrap gap-3">
          {next && (
            <form action={changeStatus}><input type="hidden" name="id" value={o.id} /><input type="hidden" name="status" value={next.to} />
              <button className="h-11 bg-accent px-6 font-medium text-ink transition hover:brightness-110">{next.label}</button></form>
          )}
          <form action={changeStatus}><input type="hidden" name="id" value={o.id} /><input type="hidden" name="status" value="cancelled" />
            <button className="h-11 border border-danger px-6 text-danger transition hover:bg-danger hover:text-paper">অর্ডার বাতিল করুন</button></form>
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="space-y-6">
          <section className="border border-stone bg-surface">
            <ul className="divide-y divide-stone text-sm">
              {o.order_items.map((i: { name_snapshot: string; price_snapshot: number; quantity: number }, k: number) => (
                <li key={k} className="flex justify-between p-3"><span>{i.name_snapshot} × {toBn(i.quantity)}</span><span>{taka(i.price_snapshot * i.quantity)}</span></li>
              ))}
            </ul>
            <dl className="space-y-1 border-t border-stone p-3 text-sm">
              <div className="flex justify-between"><dt className="text-muted">সাবটোটাল</dt><dd>{taka(o.subtotal)}</dd></div>
              {Number(o.discount) > 0 && <div className="flex justify-between"><dt className="text-muted">ছাড়</dt><dd>− {taka(o.discount)}</dd></div>}
              {Number(o.delivery_charge) > 0 && <div className="flex justify-between"><dt className="text-muted">ডেলিভারি</dt><dd>{taka(o.delivery_charge)}</dd></div>}
              <div className="flex justify-between text-base font-semibold"><dt>মোট</dt><dd>{taka(o.total)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">জমা</dt><dd>{taka(o.paid_amount)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">বাকি / প্রাপ্য</dt><dd>{taka(o.due_amount)}</dd></div>
            </dl>
          </section>

          <section className="border border-stone bg-surface p-4">
            <h2 className="font-medium">অভ্যন্তরীণ নোট</h2>
            <form action={saveNote} className="mt-2">
              <input type="hidden" name="id" value={o.id} />
              <textarea name="note" defaultValue={o.internal_note ?? ""} rows={3} className="w-full border border-stone p-2 text-sm" placeholder="শুধু স্টাফ দেখতে পাবে" />
              <button className="mt-2 h-11 bg-ink px-5 text-sm text-paper">নোট সংরক্ষণ করুন</button>
            </form>
          </section>
        </div>

        <div className="space-y-6">
          <section className="border border-stone bg-surface p-4 text-sm">
            <h2 className="font-medium">কাস্টমার</h2>
            <p className="mt-2">{o.customer_name}</p>
            <a href={`tel:${o.phone}`} className="text-accent">{toBn(o.phone)}</a>
            {o.address && <p className="mt-2 text-muted">{o.address}{o.area ? `, ${o.area}` : ""}{o.district ? `, ${o.district}` : ""}</p>}
            {o.note && <p className="mt-2"><span className="text-muted">কাস্টমারের নোট: </span>{o.note}</p>}
            <p className="mt-2 text-muted">{o.source === "manual" ? "কাউন্টার বিক্রি" : "ওয়েবসাইট অর্ডার"} · {o.payment_method === "cod" ? "ক্যাশ অন ডেলিভারি" : o.payment_method}</p>
          </section>
          <section className="border border-stone bg-surface p-4 text-sm">
            <h2 className="font-medium">অবস্থার ইতিহাস</h2>
            <ol className="mt-3 space-y-3 border-l border-stone pl-4">
              {log.map((l, k) => (
                <li key={k} className="relative">
                  <span className="absolute -left-[21px] top-1.5 h-2 w-2 bg-accent" />
                  <p className="font-medium">{STATUS_LABEL[l.status]}</p>
                  <p className="text-xs text-muted">{toBn(new Date(l.created_at).toLocaleString("en-GB"))}{l.changed_by ? ` · ${names[l.changed_by] ?? "স্টাফ"}` : " · কাস্টমার"}</p>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </>
  );
}
