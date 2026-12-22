import Link from "next/link";
import { getCategories, getFeatured, getProducts } from "@/lib/catalog";
import { ProductCard } from "@/components/ProductCard";

const spaces = [
  { key: "washroom", label: "ওয়াশরুম", img: "/images/space-washroom.jpg" },
  { key: "kitchen", label: "কিচেন", img: "/images/space-kitchen.jpg" },
  { key: "commercial", label: "কমার্শিয়াল", img: "/images/space-commercial.jpg" },
];

const trust = [
  ["১০০% খাঁটি পণ্য", "অরিজিনাল ব্র্যান্ড, সরাসরি সংগ্রহ"],
  ["ওয়ারেন্টি", "প্রতিটি পণ্যে নির্ভরযোগ্য ওয়ারেন্টি"],
  ["দ্রুত ডেলিভারি", "সারা দেশে ক্যাশ অন ডেলিভারি"],
];

const catCopy: Record<string, string> = {
  commode: "আরাম ও আধুনিক নকশার সমন্বয়",
  basin: "প্রতিটি বাথরুমের জন্য নিখুঁত ডিজাইন",
  "tap-shower": "পানির প্রতিটি ফোঁটায় বিলাসিতা",
  bathtub: "নিজের মতো করে বিশ্রামের জায়গা",
  accessories: "ছোট ছোট খুঁটিনাটিতে পূর্ণতা",
};

export default async function Home() {
  const [cats, featured, latest] = await Promise.all([
    getCategories(),
    getFeatured(),
    getProducts({ page: 1 }),
  ]);

  return (
    <>
      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-ink text-paper">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/hero.jpg" alt="" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-60" />
        <div className="absolute inset-0 -z-10 bg-ink/40" />
        <div className="mx-auto flex min-h-[78vh] max-w-6xl flex-col justify-center px-4 py-20">
          <p className="text-sm tracking-[0.3em] text-accent uppercase">Ehan Metal Showroom</p>
          <h1 className="mt-4 font-display text-5xl font-light leading-tight md:text-[56px]">
            আপনার বাথরুমের জন্য
            <br />
            সেরা সংগ্রহ
          </h1>
          <p className="mt-5 max-w-md text-stone">কমোড, বেসিন, ট্যাপ ও শাওয়ার — খাঁটি পণ্য, ওয়ারেন্টিসহ।</p>
          <Link href="/products" className="mt-8 inline-flex h-12 w-fit items-center bg-accent px-8 font-medium text-ink hover:opacity-90">
            প্রোডাক্ট দেখুন
          </Link>
        </div>
      </section>

      {/* Trust strip */}
      <section className="border-b border-stone bg-surface">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 md:grid-cols-3">
          {trust.map(([t, d]) => (
            <div key={t}>
              <p className="font-medium">{t}</p>
              <p className="text-sm text-muted">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Category blocks */}
      <section className="mx-auto max-w-6xl px-4 pt-20">
        <h2 className="font-display text-4xl font-light">ক্যাটাগরি</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {cats.map((c, i) => (
            <Link key={c.id} href={`/products?category=${c.slug}`}
              className={`group relative isolate block overflow-hidden bg-ink text-paper ${i === 0 ? "md:col-span-2 md:aspect-[21/9]" : ""} aspect-[4/3] md:aspect-auto md:min-h-[320px]`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.image_url ?? `/images/cat-${c.slug.replace("tap-shower", "tap-shower")}.jpg`} alt="" loading="lazy"
                className="absolute inset-0 -z-10 h-full w-full object-cover opacity-70 transition-transform duration-500 group-hover:scale-105" />
              <div className="absolute inset-0 -z-10 bg-ink/45" />
              <div className="flex h-full flex-col justify-end p-6">
                <h3 className="font-display text-3xl font-light">{c.name}</h3>
                <p className="mt-1 text-sm text-stone">{catCopy[c.slug] ?? ""}</p>
                <span className="mt-3 text-sm text-accent">এক্সপ্লোর করুন →</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Shop by space */}
      <section className="mx-auto max-w-6xl px-4 pt-20">
        <h2 className="font-display text-4xl font-light">স্পেস অনুযায়ী কিনুন</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {spaces.map((s) => (
            <Link key={s.key} href={`/products?space=${s.key}`} className="group relative isolate block aspect-[4/3] overflow-hidden bg-ink text-paper">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.img} alt="" loading="lazy" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-70 transition-transform duration-500 group-hover:scale-105" />
              <div className="absolute inset-0 -z-10 bg-ink/45" />
              <p className="absolute bottom-4 left-5 font-display text-2xl">{s.label}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured */}
      {featured.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pt-20">
          <div className="flex items-end justify-between">
            <h2 className="font-display text-4xl font-light">ফিচার্ড প্রোডাক্ট</h2>
            <Link href="/products" className="text-sm text-accent">সব দেখুন →</Link>
          </div>
          <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {featured.slice(0, 4).map((p) => <ProductCard key={p.id} p={p} />)}
          </div>
        </section>
      )}

      {/* New arrivals */}
      <section className="mx-auto max-w-6xl px-4 pt-20">
        <h2 className="font-display text-4xl font-light">নতুন এসেছে</h2>
        <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {latest.items.slice(0, 4).map((p) => <ProductCard key={p.id} p={p} />)}
        </div>
      </section>

      {/* Showroom */}
      <section className="mt-20 bg-ink text-paper">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-14 md:grid-cols-2">
          <div>
            <h2 className="font-display text-4xl font-light">আমাদের শোরুমে আসুন</h2>
            <p className="mt-3 max-w-md text-stone">নিজের চোখে দেখে, হাতে ছুঁয়ে পছন্দ করুন। আমাদের বিশেষজ্ঞরা সাহায্য করবেন।</p>
          </div>
          <div className="space-y-2 text-sm text-stone md:text-right">
            <p>ঠিকানা: শোরুমের ঠিকানা এখানে যুক্ত হবে</p>
            <p>ফোন: ০১XXX-XXXXXX</p>
            <Link href="/contact" className="mt-3 inline-flex h-11 items-center border border-accent px-6 text-accent">যোগাযোগ করুন</Link>
          </div>
        </div>
      </section>
    </>
  );
}
