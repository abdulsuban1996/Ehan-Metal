"use client";

import Link from "next/link";
import Image from "next/image";
import { useCart } from "@/components/CartProvider";
import { taka, toBn } from "@/lib/format";

export default function CartPage() {
  const { items, ready, setQty, remove, subtotal } = useCart();

  if (!ready) return <div className="mx-auto max-w-3xl px-4 py-24 text-muted">লোড হচ্ছে…</div>;

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <h1 className="font-display text-4xl font-light">আপনার কার্ট খালি</h1>
        <p className="mt-3 text-muted">পছন্দের পণ্য দেখে কার্টে যোগ করুন।</p>
        <Link href="/products" className="mt-6 inline-flex h-12 items-center bg-accent px-8 font-medium text-ink">প্রোডাক্ট দেখুন</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 lg:grid-cols-[1fr_340px]">
      <div>
        <h1 className="font-display text-4xl font-light">কার্ট</h1>
        <ul className="mt-6 divide-y divide-stone border-y border-stone">
          {items.map((i) => (
            <li key={i.id} className="flex gap-4 py-4">
              <Link href={`/products/${i.slug}`} className="relative h-24 w-24 shrink-0 overflow-hidden bg-stone/40">
                {i.image && <Image src={i.image} alt={i.name} fill sizes="96px" className="object-cover" />}
              </Link>
              <div className="flex flex-1 flex-col justify-between">
                <div className="flex justify-between gap-2">
                  <Link href={`/products/${i.slug}`} className="font-medium hover:text-accent">{i.name}</Link>
                  <p className="font-semibold">{taka(i.price * i.qty)}</p>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex h-11 items-center border border-stone bg-surface">
                    <button aria-label="কমান" onClick={() => setQty(i.id, i.qty - 1)} className="h-11 w-11 hover:text-accent">−</button>
                    <span className="w-9 text-center">{toBn(i.qty)}</span>
                    <button aria-label="বাড়ান" onClick={() => setQty(i.id, i.qty + 1)} disabled={i.qty >= i.stock} className="h-11 w-11 hover:text-accent disabled:opacity-30">+</button>
                  </div>
                  <button onClick={() => remove(i.id)} className="h-11 px-2 text-sm text-danger hover:underline">সরান</button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <aside className="h-fit border border-stone bg-surface p-5 lg:sticky lg:top-6">
        <h2 className="font-medium">অর্ডারের সারাংশ</h2>
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between"><dt className="text-muted">সাবটোটাল</dt><dd>{taka(subtotal)}</dd></div>
          <div className="flex justify-between"><dt className="text-muted">ডেলিভারি চার্জ</dt><dd>চেকআউটে হিসাব হবে</dd></div>
        </dl>
        <Link href="/checkout" className="mt-6 grid h-12 place-items-center bg-accent font-medium text-ink transition hover:brightness-110">চেকআউটে যান</Link>
        <p className="mt-3 text-xs text-muted">পেমেন্ট: ক্যাশ অন ডেলিভারি</p>
      </aside>
    </div>
  );
}
