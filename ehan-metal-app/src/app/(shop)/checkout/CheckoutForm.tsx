"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "@/components/CartProvider";
import { DISTRICTS, taka, toBn } from "@/lib/format";
import { placeOrder } from "./actions";

type Cfg = { inside_city: number; outside_city: number; inside_district: string; free_above: number | null };

export function CheckoutForm({ cfg }: { cfg: Cfg }) {
  const { items, ready, subtotal, clear } = useCart();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const [district, setDistrict] = useState("");

  if (!ready) return <div className="mx-auto max-w-3xl px-4 py-24 text-muted">লোড হচ্ছে…</div>;
  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <h1 className="font-display text-4xl font-light">কার্ট খালি</h1>
        <p className="mt-3 text-muted">অর্ডার করতে আগে পণ্য যোগ করুন।</p>
        <Link href="/products" className="mt-6 inline-flex h-12 items-center bg-accent px-8 font-medium text-ink">প্রোডাক্ট দেখুন</Link>
      </div>
    );
  }

  const free = cfg.free_above != null && subtotal >= cfg.free_above;
  const delivery = !district ? null : free ? 0 : district === cfg.inside_district ? cfg.inside_city : cfg.outside_city;

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const f = new FormData(e.currentTarget);
    start(async () => {
      const res = await placeOrder({
        items: items.map((i) => ({ id: i.id, qty: i.qty })),
        name: String(f.get("name")), phone: String(f.get("phone")), district: String(f.get("district")),
        area: String(f.get("area")), address: String(f.get("address")), note: String(f.get("note")),
      });
      if (!res.ok) return setError(res.error);
      clear();
      router.push(`/order/${res.token}`);
    });
  }

  const field = "mt-1 h-12 w-full border border-stone bg-surface px-3 focus:border-accent";
  return (
    <form onSubmit={submit} className="mx-auto grid max-w-6xl gap-10 px-4 py-12 lg:grid-cols-[1fr_360px]">
      <div className="space-y-5">
        <h1 className="font-display text-4xl font-light">চেকআউট</h1>
        <label className="block text-sm font-medium">আপনার নাম
          <input name="name" required autoComplete="name" className={field} /></label>
        <label className="block text-sm font-medium">মোবাইল নম্বর
          <input name="phone" required inputMode="tel" autoComplete="tel" placeholder="০১৭XXXXXXXX" className={field} /></label>
        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block text-sm font-medium">জেলা
            <select name="district" required value={district} onChange={(e) => setDistrict(e.target.value)} className={field}>
              <option value="">জেলা বেছে নিন</option>
              {DISTRICTS.map((d) => <option key={d}>{d}</option>)}
            </select></label>
          <label className="block text-sm font-medium">এলাকা / থানা
            <input name="area" autoComplete="address-level2" className={field} /></label>
        </div>
        <label className="block text-sm font-medium">পুরো ঠিকানা
          <textarea name="address" required rows={3} autoComplete="street-address" className={`${field} h-auto py-2`} /></label>
        <label className="block text-sm font-medium">নোট (ঐচ্ছিক)
          <textarea name="note" rows={2} className={`${field} h-auto py-2`} /></label>
        <div className="border border-stone bg-surface p-4 text-sm">
          <p className="font-medium">পেমেন্ট: ক্যাশ অন ডেলিভারি</p>
          <p className="text-muted">পণ্য হাতে পেয়ে টাকা দিন।</p>
        </div>
      </div>

      <aside className="h-fit border border-stone bg-surface p-5 lg:sticky lg:top-6">
        <h2 className="font-medium">অর্ডারের সারাংশ</h2>
        <ul className="mt-3 divide-y divide-stone text-sm">
          {items.map((i) => (
            <li key={i.id} className="flex justify-between gap-2 py-2">
              <span>{i.name} × {toBn(i.qty)}</span><span>{taka(i.price * i.qty)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-3 space-y-2 border-t border-stone pt-3 text-sm">
          <div className="flex justify-between"><dt className="text-muted">সাবটোটাল</dt><dd>{taka(subtotal)}</dd></div>
          <div className="flex justify-between"><dt className="text-muted">ডেলিভারি চার্জ</dt>
            <dd>{delivery == null ? "জেলা বেছে নিন" : delivery === 0 ? "ফ্রি" : taka(delivery)}</dd></div>
          <div className="flex justify-between text-base font-semibold"><dt>মোট</dt><dd>{taka(subtotal + (delivery ?? 0))}</dd></div>
        </dl>
        {error && <p role="alert" className="mt-4 text-sm text-danger">{error}</p>}
        <button disabled={pending} className="mt-5 h-12 w-full bg-accent font-medium text-ink transition hover:brightness-110 disabled:opacity-50">
          {pending ? "অর্ডার হচ্ছে…" : "অর্ডার নিশ্চিত করুন"}
        </button>
      </aside>
    </form>
  );
}
