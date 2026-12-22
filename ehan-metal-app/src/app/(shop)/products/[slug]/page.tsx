import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getProduct, taka } from "@/lib/catalog";
import { SafeImage } from "@/components/SafeImage";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const p = await getProduct((await params).slug);
  return p ? { title: `${p.name} | এহান মেটাল`, description: p.description ?? undefined } : {};
}

export default async function ProductPage({ params }: Params) {
  const p = await getProduct((await params).slug);
  if (!p) notFound();
  const out = p.stock <= 0;
  const ld = {
    "@context": "https://schema.org", "@type": "Product", name: p.name, description: p.description,
    image: p.images, brand: p.brand?.name,
    offers: { "@type": "Offer", priceCurrency: "BDT", price: p.sale_price ?? p.price,
      availability: out ? "https://schema.org/OutOfStock" : "https://schema.org/InStock" },
  };

  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 md:grid-cols-2">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <div className="space-y-3">
        <div className="relative aspect-square overflow-hidden rounded-lg border border-stone bg-surface">
          <SafeImage src={p.images[0]} alt={p.name} sizes="(min-width: 768px) 50vw, 100vw" priority />
        </div>
        {p.images.length > 1 && (
          <div className="grid grid-cols-4 gap-3">
            {p.images.slice(1).map((u) => (
              <div key={u} className="relative aspect-square overflow-hidden rounded border border-stone">
                <SafeImage src={u} alt="" sizes="15vw" className="transition-transform duration-500 hover:scale-110" />
              </div>
            ))}
          </div>
        )}
      </div>
      <div>
        {p.brand && <p className="text-sm text-muted">{p.brand.name}</p>}
        <h1 className="font-display text-4xl font-light">{p.name}</h1>
        <p className="mt-3 text-2xl">
          {p.sale_price != null ? (
            <><span className="font-semibold text-accent">{taka(p.sale_price)}</span>{" "}
              <span className="text-base text-muted line-through">{taka(p.price)}</span></>
          ) : <span className="font-semibold">{taka(p.price)}</span>}
        </p>
        <p className={`mt-1 text-sm ${out ? "text-danger" : "text-success"}`}>{out ? "স্টক শেষ" : "স্টকে আছে"}</p>
        {p.description && <p className="mt-6 max-w-prose text-muted">{p.description}</p>}
        <div className="mt-6 flex flex-wrap gap-3">
          <button disabled={out} className="h-12 bg-accent px-8 font-medium text-ink transition duration-300 hover:-translate-y-0.5 hover:brightness-110 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0">
            কার্টে রাখুন
          </button>
          <a href="https://wa.me/" className="grid h-12 place-items-center border border-ink px-6">হোয়াটসঅ্যাপে জানুন</a>
        </div>
        {Object.keys(p.specs ?? {}).length > 0 && (
          <table className="mt-10 w-full text-sm">
            <tbody>
              {Object.entries(p.specs).map(([k, v]) => (
                <tr key={k} className="border-t border-stone">
                  <th className="w-1/3 py-3 text-left font-medium text-muted">{k}</th><td className="py-3">{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
