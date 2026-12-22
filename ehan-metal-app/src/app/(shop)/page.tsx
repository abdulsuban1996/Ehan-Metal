import Link from "next/link";
import { getCategories, getFeatured, getProducts } from "@/lib/catalog";
import { ProductCard } from "@/components/ProductCard";
import { SafeImage } from "@/components/SafeImage";
import { Reveal } from "@/components/Reveal";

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

function Tile({ href, src, title, sub, className = "" }: { href: string; src: string; title: string; sub?: string; className?: string }) {
  return (
    <Link href={href} className={`group relative isolate block overflow-hidden bg-ink text-paper ${className}`}>
      <SafeImage src={src} alt={title} sizes="(min-width: 768px) 50vw, 100vw"
        className="opacity-80 transition-transform duration-700 ease-out group-hover:scale-105" />
      <div className="absolute inset-0 bg-ink/35 transition-colors duration-500 group-hover:bg-ink/20" />
      <div className="absolute inset-x-0 bottom-0 p-6">
        <h3 className="font-display text-3xl font-light">{title}</h3>
        {sub && <p className="mt-1 text-sm text-stone">{sub}</p>}
        <span className="mt-3 inline-block text-sm text-accent transition-transform duration-300 group-hover:translate-x-2">
          এক্সপ্লোর করুন →
        </span>
      </div>
    </Link>
  );
}

export default async function Home() {
  const [cats, featured, latest] = await Promise.all([getCategories(), getFeatured(), getProducts({ page: 1 })]);

  return (
    <>
      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-ink text-paper">
        <div className="hero-zoom absolute inset-0 -z-10">
          <SafeImage src="/images/hero.jpg" alt="এহান মেটাল শোরুম" priority sizes="100vw" className="opacity-60" />
        </div>
        <div className="absolute inset-0 -z-10 bg-ink/40" />
        <div className="mx-auto flex min-h-[78vh] max-w-6xl flex-col justify-center px-4 py-20">
          <p className="fade-up text-sm tracking-[0.3em] text-accent uppercase">Ehan Metal Showroom</p>
          <h1 className="fade-up-2 mt-4 font-display text-5xl font-light leading-tight md:text-[56px]">
            আপনার বাথরুমের জন্য
            <br />
            সেরা সংগ্রহ
          </h1>
          <p className="fade-up-2 mt-5 max-w-md text-stone">কমোড, বেসিন, ট্যাপ ও শাওয়ার — খাঁটি পণ্য, ওয়ারেন্টিসহ।</p>
          <Link href="/products"
            className="fade-up-3 mt-8 inline-flex h-12 w-fit items-center bg-accent px-8 font-medium text-ink transition duration-300 hover:-translate-y-0.5 hover:brightness-110">
            প্রোডাক্ট দেখুন
          </Link>
        </div>
      </section>

      {/* Trust strip */}
      <section className="border-b border-stone bg-surface">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 md:grid-cols-3">
          {trust.map(([t, d], i) => (
            <Reveal key={t} delay={i * 120}>
              <p className="font-medium">{t}</p>
              <p className="text-sm text-muted">{d}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Category blocks */}
      <section className="mx-auto max-w-6xl px-4 pt-20">
        <Reveal><h2 className="font-display text-4xl font-light">ক্যাটাগরি</h2></Reveal>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {cats.map((c, i) => (
            <Reveal key={c.id} delay={(i % 2) * 120} className={i === 0 ? "md:col-span-2" : ""}>
              <Tile href={`/products?category=${c.slug}`} src={c.image_url ?? `/images/cat-${c.slug}.jpg`} title={c.name}
                sub={catCopy[c.slug]} className={i === 0 ? "aspect-[4/3] md:aspect-[21/9]" : "aspect-[4/3]"} />
            </Reveal>
          ))}
        </div>
      </section>

      {/* Shop by space */}
      <section className="mx-auto max-w-6xl px-4 pt-20">
        <Reveal><h2 className="font-display text-4xl font-light">স্পেস অনুযায়ী কিনুন</h2></Reveal>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {spaces.map((s, i) => (
            <Reveal key={s.key} delay={i * 120}>
              <Tile href={`/products?space=${s.key}`} src={s.img} title={s.label} className="aspect-[4/3]" />
            </Reveal>
          ))}
        </div>
      </section>

      {/* Featured */}
      {featured.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pt-20">
          <Reveal>
            <div className="flex items-end justify-between">
              <h2 className="font-display text-4xl font-light">ফিচার্ড প্রোডাক্ট</h2>
              <Link href="/products" className="text-sm text-accent">সব দেখুন →</Link>
            </div>
          </Reveal>
          <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {featured.slice(0, 4).map((p, i) => (
              <Reveal key={p.id} delay={i * 100}><ProductCard p={p} /></Reveal>
            ))}
          </div>
        </section>
      )}

      {/* New arrivals */}
      <section className="mx-auto max-w-6xl px-4 pt-20">
        <Reveal><h2 className="font-display text-4xl font-light">নতুন এসেছে</h2></Reveal>
        <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {latest.items.slice(0, 4).map((p, i) => (
            <Reveal key={p.id} delay={i * 100}><ProductCard p={p} /></Reveal>
          ))}
        </div>
      </section>

      {/* Showroom */}
      <section className="mt-20 bg-ink text-paper">
        <Reveal>
          <div className="mx-auto grid max-w-6xl gap-6 px-4 py-14 md:grid-cols-2">
            <div>
              <h2 className="font-display text-4xl font-light">আমাদের শোরুমে আসুন</h2>
              <p className="mt-3 max-w-md text-stone">নিজের চোখে দেখে, হাতে ছুঁয়ে পছন্দ করুন। আমাদের বিশেষজ্ঞরা সাহায্য করবেন।</p>
            </div>
            <div className="space-y-2 text-sm text-stone md:text-right">
              <p>ঠিকানা: শোরুমের ঠিকানা এখানে যুক্ত হবে</p>
              <p>ফোন: ০১XXX-XXXXXX</p>
              <Link href="/contact" className="mt-3 inline-flex h-11 items-center border border-accent px-6 text-accent transition hover:bg-accent hover:text-ink">
                যোগাযোগ করুন
              </Link>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  );
}
