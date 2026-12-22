import Link from "next/link";
import { getCategories, getProducts, toBn, PAGE_SIZE } from "@/lib/catalog";
import { ProductCard } from "@/components/ProductCard";

type SP = { space?: string; category?: string; sort?: string; min?: string; max?: string; stock?: string; page?: string };

export const metadata = { title: "প্রোডাক্ট | এহান মেটাল" };

export default async function Products({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const page = Number(sp.page) || 1;
  const [cats, { items, total }] = await Promise.all([
    getCategories(),
    getProducts({
      category: sp.category, space: sp.space, sort: sp.sort, page, inStock: sp.stock === "1",
      min: sp.min ? Number(sp.min) : undefined, max: sp.max ? Number(sp.max) : undefined,
    }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const qs = (o: Record<string, string | undefined>) => {
    const u = new URLSearchParams();
    Object.entries({ ...sp, ...o }).forEach(([k, v]) => v && u.set(k, v));
    return `/products?${u}`;
  };
  const input = "mt-1 h-11 w-full border border-stone bg-surface px-3";

  const filters = (
    <form className="space-y-5">
      <div>
        <p className="text-sm font-medium">ক্যাটাগরি</p>
        <ul className="mt-1">
          <li><Link href={qs({ category: undefined, page: undefined })} className="inline-block py-2 text-sm">সব</Link></li>
          {cats.map((c) => (
            <li key={c.id}>
              <Link href={qs({ category: c.slug, page: undefined })}
                className={`inline-block py-2 text-sm ${sp.category === c.slug ? "font-semibold text-accent" : ""}`}>
                {c.name}
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <label className="block text-sm font-medium">সর্বনিম্ন দাম
        <input name="min" type="number" defaultValue={sp.min} className={input} /></label>
      <label className="block text-sm font-medium">সর্বোচ্চ দাম
        <input name="max" type="number" defaultValue={sp.max} className={input} /></label>
      <label className="flex min-h-11 items-center gap-2 text-sm">
        <input type="checkbox" name="stock" value="1" defaultChecked={sp.stock === "1"} className="h-5 w-5" /> শুধু স্টকে আছে
      </label>
      {sp.category && <input type="hidden" name="category" value={sp.category} />}
      {sp.sort && <input type="hidden" name="sort" value={sp.sort} />}
      <button className="h-11 w-full bg-ink text-paper">ফিল্টার করুন</button>
    </form>
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="font-display text-4xl font-light">প্রোডাক্ট</h1>
      <div className="mt-8 grid gap-8 md:grid-cols-[220px_1fr]">
        <aside className="hidden md:block">{filters}</aside>
        <details className="md:hidden">
          <summary className="flex h-11 cursor-pointer items-center border border-stone px-3 text-sm">ফিল্টার</summary>
          <div className="mt-3">{filters}</div>
        </details>
        <section>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-sm">
            <p className="text-muted">{toBn(total)}টি প্রোডাক্ট</p>
            <div className="flex gap-1">
              {[["", "নতুন"], ["price_asc", "দাম কম-বেশি"], ["price_desc", "দাম বেশি-কম"]].map(([v, l]) => (
                <Link key={v} href={qs({ sort: v || undefined, page: undefined })}
                  className={`flex h-11 items-center border px-3 ${(sp.sort ?? "") === v ? "border-accent text-accent" : "border-stone"}`}>{l}</Link>
              ))}
            </div>
          </div>
          {items.length === 0 ? (
            <p className="py-16 text-muted">কোনো প্রোডাক্ট পাওয়া যায়নি। ফিল্টার বদলে আবার চেষ্টা করুন।</p>
          ) : (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">{items.map((p) => <ProductCard key={p.id} p={p} />)}</div>
          )}
          {pages > 1 && (
            <nav className="mt-8 flex gap-2" aria-label="পেজ">
              {Array.from({ length: pages }, (_, i) => (
                <Link key={i} href={qs({ page: String(i + 1) })}
                  className={`grid h-11 min-w-11 place-items-center border ${page === i + 1 ? "border-accent text-accent" : "border-stone"}`}>
                  {toBn(i + 1)}
                </Link>
              ))}
            </nav>
          )}
        </section>
      </div>
    </div>
  );
}
