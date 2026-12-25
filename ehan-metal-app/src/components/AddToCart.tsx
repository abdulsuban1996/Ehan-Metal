"use client";

import { useState } from "react";
import { useCart, type CartItem } from "./CartProvider";
import Link from "next/link";

export function AddToCart({ item, className = "" }: { item: Omit<CartItem, "qty">; className?: string }) {
  const { add } = useCart();
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const out = item.stock <= 0;

  return (
    <div className={className}>
      <div className="flex flex-wrap items-center gap-3">
        {!out && (
          <div className="flex h-12 items-center border border-stone bg-surface">
            <button type="button" aria-label="কমান" onClick={() => setQty((q) => Math.max(1, q - 1))} className="h-12 w-11 text-lg hover:text-accent">−</button>
            <span className="w-10 text-center" aria-live="polite">{qty}</span>
            <button type="button" aria-label="বাড়ান" onClick={() => setQty((q) => Math.min(item.stock, q + 1))} className="h-12 w-11 text-lg hover:text-accent">+</button>
          </div>
        )}
        <button
          type="button"
          disabled={out}
          onClick={() => { add(item, qty); setAdded(true); setTimeout(() => setAdded(false), 2200); }}
          className="h-12 bg-accent px-8 font-medium text-ink transition duration-300 hover:-translate-y-0.5 hover:brightness-110 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0"
        >
          {out ? "স্টক শেষ" : added ? "যোগ হয়েছে ✓" : "কার্টে রাখুন"}
        </button>
      </div>
      {added && (
        <p className="mt-3 text-sm text-success" role="status">
          কার্টে যোগ হয়েছে। <Link href="/cart" className="underline">কার্ট দেখুন</Link>
        </p>
      )}
    </div>
  );
}
