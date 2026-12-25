"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { taka, toBn } from "@/lib/format";
import { createSale } from "./actions";

type P = { id: string; name: string; sku: string | null; price: number; stock: number };
type C = { id: string; name: string; phone: string | null };
type Line = { id: string; name: string; qty: number; price: number; stock: number };

export function MemoForm({ products, customers }: { products: P[]; customers: C[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [q, setQ] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [customerId, setCustomerId] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [discount, setDiscount] = useState(0);
  const [paid, setPaid] = useState<number | "">("");
  const [method, setMethod] = useState("cash");
  const [error, setError] = useState("");

  const results = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return [];
    return products.filter((p) => p.name.toLowerCase().includes(t) || p.sku?.toLowerCase().includes(t)).slice(0, 6);
  }, [q, products]);

  const subtotal = lines.reduce((n, l) => n + l.qty * l.price, 0);
  const total = Math.max(0, subtotal - discount);
  const paidNow = paid === "" ? total : paid;
  const due = Math.max(0, total - paidNow);

  function add(p: P) {
    if (p.stock <= 0) return;
    setLines((ls) => ls.some((l) => l.id === p.id) ? ls.map((l) => l.id === p.id ? { ...l, qty: Math.min(p.stock, l.qty + 1) } : l)
      : [...ls, { id: p.id, name: p.name, qty: 1, price: p.price, stock: p.stock }]);
    setQ("");
  }
  const upd = (id: string, patch: Partial<Line>) => setLines((ls) => ls.map((l) => (l.id === id ? { ...l, ...patch } : l)));

  function submit() {
    setError("");
    start(async () => {
      const res = await createSale({
        items: lines.map((l) => ({ id: l.id, qty: l.qty, price: l.price })),
        customerId, name, phone, address, discount, paid: paidNow, method,
      });
      if (!res.ok) return setError(res.error);
      router.push(`/admin/orders/${res.orderId}/invoice?layout=receipt`);
    });
  }

  const input = "h-11 w-full border border-stone bg-surface px-3 text-sm";
  return (
    <div className="mt-5 grid gap-6 lg:grid-cols-[2fr_1fr]">
      <div className="space-y-4">
        <div className="relative">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="পণ্যের নাম বা SKU লিখে খুঁজুন" className={input} autoFocus />
          {results.length > 0 && (
            <ul className="absolute z-10 mt-1 w-full border border-stone bg-surface shadow-lg">
              {results.map((p) => (
                <li key={p.id}>
                  <button type="button" onClick={() => add(p)} disabled={p.stock <= 0}
                    className="flex min-h-11 w-full items-center justify-between px-3 text-left text-sm hover:bg-paper disabled:opacity-40">
                    <span>{p.name}</span><span className="text-muted">{taka(p.price)} · {p.stock <= 0 ? "স্টক শেষ" : `${toBn(p.stock)} টি`}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <ul className="divide-y divide-stone border border-stone bg-surface">
          {lines.length === 0 && <li className="p-4 text-sm text-muted">উপরে খুঁজে পণ্য যোগ করুন।</li>}
          {lines.map((l) => (
            <li key={l.id} className="flex flex-wrap items-center gap-3 p-3">
              <span className="min-w-40 flex-1 text-sm font-medium">{l.name}</span>
              <label className="text-xs text-muted">দাম
                <input type="number" min={0} value={l.price} onChange={(e) => upd(l.id, { price: Number(e.target.value) })} className="mt-1 h-11 w-28 border border-stone px-2 text-sm text-ink" /></label>
              <label className="text-xs text-muted">পরিমাণ
                <input type="number" min={1} max={l.stock} value={l.qty} onChange={(e) => upd(l.id, { qty: Math.max(1, Math.min(l.stock, Number(e.target.value))) })} className="mt-1 h-11 w-20 border border-stone px-2 text-sm text-ink" /></label>
              <span className="w-24 text-right text-sm font-medium">{taka(l.qty * l.price)}</span>
              <button type="button" aria-label="সরান" onClick={() => setLines((ls) => ls.filter((x) => x.id !== l.id))} className="h-11 w-11 text-danger">✕</button>
            </li>
          ))}
        </ul>
      </div>

      <aside className="h-fit space-y-3 border border-stone bg-surface p-4">
        <h2 className="font-medium">কাস্টমার</h2>
        <select value={customerId} onChange={(e) => setCustomerId(e.target.value)} className={input}>
          <option value="">নতুন / ওয়াক-ইন কাস্টমার</option>
          {customers.map((c) => <option key={c.id} value={c.id}>{c.name}{c.phone ? ` — ${c.phone}` : ""}</option>)}
        </select>
        {!customerId && (
          <>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="নাম (বাকি রাখলে আবশ্যক)" className={input} />
            <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="ফোন" inputMode="tel" className={input} />
            <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="ঠিকানা (ঐচ্ছিক)" className={input} />
          </>
        )}
        <label className="block text-xs text-muted">ছাড় (৳)
          <input type="number" min={0} value={discount} onChange={(e) => setDiscount(Number(e.target.value))} className={`${input} mt-1 text-ink`} /></label>
        <label className="block text-xs text-muted">এখন জমা (৳) — ফাঁকা রাখলে পুরো টাকা
          <input type="number" min={0} value={paid} onChange={(e) => setPaid(e.target.value === "" ? "" : Number(e.target.value))} className={`${input} mt-1 text-ink`} /></label>
        <select value={method} onChange={(e) => setMethod(e.target.value)} className={input}>
          <option value="cash">ক্যাশ</option><option value="bkash">বিকাশ</option><option value="bank">ব্যাংক</option>
        </select>

        <dl className="space-y-1 border-t border-stone pt-3 text-sm">
          <div className="flex justify-between"><dt className="text-muted">সাবটোটাল</dt><dd>{taka(subtotal)}</dd></div>
          <div className="flex justify-between text-base font-semibold"><dt>মোট</dt><dd>{taka(total)}</dd></div>
          <div className="flex justify-between"><dt className="text-muted">জমা</dt><dd>{taka(paidNow)}</dd></div>
          <div className={`flex justify-between font-medium ${due > 0 ? "text-warning" : ""}`}><dt>বাকি</dt><dd>{taka(due)}</dd></div>
        </dl>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <button type="button" onClick={submit} disabled={pending || lines.length === 0}
          className="h-12 w-full bg-accent font-medium text-ink transition hover:brightness-110 disabled:opacity-40">
          {pending ? "সংরক্ষণ হচ্ছে…" : "বিক্রি সম্পন্ন করুন"}
        </button>
      </aside>
    </div>
  );
}
