"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { taka } from "@/lib/format";
import { createPurchase } from "../../suppliers/actions";

type P = { id: string; name: string; sku: string | null; cost: number };
type Line = { id: string; name: string; qty: number; cost: number };

export function PurchaseForm({ suppliers, products, initialSupplier }: { suppliers: { id: string; name: string }[]; products: P[]; initialSupplier: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [supplierId, setSupplierId] = useState(initialSupplier);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [q, setQ] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [paid, setPaid] = useState(0);
  const [method, setMethod] = useState("cash");
  const [note, setNote] = useState("");
  const [updateCost, setUpdateCost] = useState(true);
  const [error, setError] = useState("");

  const results = useMemo(() => {
    const t = q.trim().toLowerCase();
    return t ? products.filter((p) => p.name.toLowerCase().includes(t) || p.sku?.toLowerCase().includes(t)).slice(0, 6) : [];
  }, [q, products]);
  const total = lines.reduce((n, l) => n + l.qty * l.cost, 0);
  const upd = (id: string, patch: Partial<Line>) => setLines((ls) => ls.map((l) => (l.id === id ? { ...l, ...patch } : l)));

  function submit() {
    setError("");
    start(async () => {
      const res = await createPurchase({ supplierId, date, paid, method, note, updateCost, items: lines.map((l) => ({ id: l.id, qty: l.qty, cost: l.cost })) });
      if (!res.ok) return setError(res.error);
      router.push(`/admin/suppliers/${supplierId}?ok=1`);
    });
  }
  const input = "h-11 w-full border border-stone bg-surface px-3 text-sm";

  return (
    <div className="mt-5 grid gap-6 lg:grid-cols-[2fr_1fr]">
      <div className="space-y-4">
        <div className="relative">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="পণ্যের নাম বা SKU লিখে খুঁজুন" className={input} />
          {results.length > 0 && (
            <ul className="absolute z-10 mt-1 w-full border border-stone bg-surface shadow-lg">
              {results.map((p) => (
                <li key={p.id}><button type="button" onClick={() => { setLines((ls) => ls.some((l) => l.id === p.id) ? ls : [...ls, { id: p.id, name: p.name, qty: 1, cost: p.cost }]); setQ(""); }}
                  className="flex min-h-11 w-full items-center justify-between px-3 text-left text-sm hover:bg-paper"><span>{p.name}</span><span className="text-muted">আগের ক্রয়মূল্য {taka(p.cost)}</span></button></li>
              ))}
            </ul>
          )}
        </div>
        <ul className="divide-y divide-stone border border-stone bg-surface">
          {lines.length === 0 && <li className="p-4 text-sm text-muted">উপরে খুঁজে পণ্য যোগ করুন।</li>}
          {lines.map((l) => (
            <li key={l.id} className="flex flex-wrap items-center gap-3 p-3">
              <span className="min-w-40 flex-1 text-sm font-medium">{l.name}</span>
              <label className="text-xs text-muted">ক্রয়মূল্য
                <input type="number" min={0} value={l.cost} onChange={(e) => upd(l.id, { cost: Number(e.target.value) })} className="mt-1 h-11 w-28 border border-stone px-2 text-sm text-ink" /></label>
              <label className="text-xs text-muted">পরিমাণ
                <input type="number" min={1} value={l.qty} onChange={(e) => upd(l.id, { qty: Math.max(1, Number(e.target.value)) })} className="mt-1 h-11 w-20 border border-stone px-2 text-sm text-ink" /></label>
              <span className="w-24 text-right text-sm font-medium">{taka(l.qty * l.cost)}</span>
              <button type="button" aria-label="সরান" onClick={() => setLines((ls) => ls.filter((x) => x.id !== l.id))} className="h-11 w-11 text-danger">✕</button>
            </li>
          ))}
        </ul>
      </div>
      <aside className="h-fit space-y-3 border border-stone bg-surface p-4">
        <select value={supplierId} onChange={(e) => setSupplierId(e.target.value)} className={input}>
          <option value="">সাপ্লায়ার বেছে নিন</option>
          {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={input} />
        <label className="block text-xs text-muted">এখন পরিশোধ (৳)
          <input type="number" min={0} value={paid} onChange={(e) => setPaid(Number(e.target.value))} className={`${input} mt-1 text-ink`} /></label>
        <select value={method} onChange={(e) => setMethod(e.target.value)} className={input}><option value="cash">ক্যাশ</option><option value="bkash">বিকাশ</option><option value="bank">ব্যাংক</option></select>
        <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="নোট (ঐচ্ছিক)" className={input} />
        <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={updateCost} onChange={(e) => setUpdateCost(e.target.checked)} className="h-5 w-5" /> পণ্যের ক্রয়মূল্য আপডেট করুন</label>
        <dl className="space-y-1 border-t border-stone pt-3 text-sm">
          <div className="flex justify-between text-base font-semibold"><dt>মোট</dt><dd>{taka(total)}</dd></div>
          <div className="flex justify-between"><dt className="text-muted">পরিশোধ</dt><dd>{taka(paid)}</dd></div>
          <div className="flex justify-between font-medium"><dt>বাকি (পাওনা)</dt><dd>{taka(Math.max(0, total - paid))}</dd></div>
        </dl>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <button type="button" onClick={submit} disabled={pending || lines.length === 0} className="h-12 w-full bg-accent font-medium text-ink transition hover:brightness-110 disabled:opacity-40">
          {pending ? "সংরক্ষণ হচ্ছে…" : "ক্রয় সংরক্ষণ করুন"}
        </button>
      </aside>
    </div>
  );
}
