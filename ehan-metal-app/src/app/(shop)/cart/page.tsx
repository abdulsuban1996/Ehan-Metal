import Link from "next/link";

export const metadata = { title: "কার্ট | এহান মেটাল" };

export default function Cart() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-24 text-center">
      <h1 className="font-display text-4xl font-light">আপনার কার্ট খালি</h1>
      <p className="mt-3 text-muted">পছন্দের পণ্য দেখে কার্টে যোগ করুন।</p>
      <Link href="/products" className="mt-6 inline-flex h-12 items-center bg-accent px-8 font-medium text-ink">প্রোডাক্ট দেখুন</Link>
    </div>
  );
}
