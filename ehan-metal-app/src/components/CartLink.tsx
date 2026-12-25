"use client";

import Link from "next/link";
import { useCart } from "./CartProvider";
import { toBn } from "@/lib/format";

export function CartLink() {
  const { count, ready } = useCart();
  return (
    <Link href="/cart" className="relative grid h-11 min-w-11 place-items-center px-2 text-sm hover:text-accent">
      কার্ট
      {ready && count > 0 && (
        <span key={count} className="absolute right-0 top-1 grid h-5 min-w-5 animate-bounce place-items-center bg-accent px-1 text-xs font-medium text-ink [animation-iteration-count:2]">
          {toBn(count)}
        </span>
      )}
    </Link>
  );
}
