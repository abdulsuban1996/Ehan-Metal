import Link from "next/link";
import { taka, type Product } from "@/lib/catalog";

export function Placeholder({ name }: { name: string }) {
  return (
    <div className="grid h-full w-full place-items-center bg-stone/50 p-4 text-center text-sm text-muted">{name}</div>
  );
}

export function ProductCard({ p }: { p: Product }) {
  const out = p.stock <= 0;
  return (
    <Link href={`/products/${p.slug}`} className="group block overflow-hidden rounded-lg border border-stone bg-surface">
      <div className="relative aspect-square">
        {p.images[0] ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.images[0]} alt={p.name} className="h-full w-full object-cover" loading="lazy" />
        ) : (
          <Placeholder name={p.name} />
        )}
        {p.images[1] && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.images[1]} alt="" className="absolute inset-0 hidden h-full w-full object-cover opacity-0 transition-opacity group-hover:opacity-100 md:block" loading="lazy" />
        )}
        {out && <span className="absolute left-2 top-2 bg-ink px-2 py-1 text-xs text-paper">স্টক শেষ</span>}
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
