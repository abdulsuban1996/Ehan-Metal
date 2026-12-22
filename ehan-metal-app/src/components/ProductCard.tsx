import Link from "next/link";
import { taka, type Product } from "@/lib/catalog";
import { SafeImage } from "@/components/SafeImage";

export function Placeholder({ name }: { name: string }) {
  return <SafeImage src={null} alt={name} />;
}

export function ProductCard({ p }: { p: Product }) {
  const out = p.stock <= 0;
  return (
    <Link
      href={`/products/${p.slug}`}
      className="group block overflow-hidden rounded-lg border border-stone bg-surface transition duration-300 hover:-translate-y-1 hover:shadow-lg"
    >
      <div className="relative aspect-square overflow-hidden bg-stone/30">
        <SafeImage src={p.images[0]} alt={p.name} className="transition-transform duration-700 group-hover:scale-105" />
        {p.images[1] && (
          <div className="absolute inset-0 hidden opacity-0 transition-opacity duration-500 group-hover:opacity-100 md:block">
            <SafeImage src={p.images[1]} alt="" />
          </div>
        )}
        {out && <span className="absolute left-2 top-2 bg-ink px-2 py-1 text-xs text-paper">স্টক শেষ</span>}
        {!out && p.sale_price != null && (
          <span className="absolute left-2 top-2 bg-accent px-2 py-1 text-xs font-medium text-ink">অফার</span>
        )}
      </div>
      <div className="p-3">
        {p.brand && <p className="text-xs text-muted">{p.brand.name}</p>}
        <h3 className="font-medium">{p.name}</h3>
        <p className="mt-1">
          {p.sale_price != null ? (
            <>
              <span className="font-semibold text-accent">{taka(p.sale_price)}</span>{" "}
              <span className="text-sm text-muted line-through">{taka(p.price)}</span>
            </>
          ) : (
            <span className="font-semibold">{taka(p.price)}</span>
          )}
        </p>
      </div>
    </Link>
  );
}
