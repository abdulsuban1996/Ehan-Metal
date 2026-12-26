import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/admin";
import { ProductForm } from "../ProductForm";

export const dynamic = "force-dynamic";

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireStaff(true);
  const [{ data: p }, { data: cats }, { data: brands }] = await Promise.all([
    supabase.from("products").select("*,product_images(url,path,sort_order)").eq("id", id).maybeSingle(),
    supabase.from("categories").select("id,name").order("sort_order"),
    supabase.from("brands").select("id,name").order("name"),
  ]);
  if (!p) notFound();
  const images = [...p.product_images].sort((a, b) => a.sort_order - b.sort_order).map((i) => ({ url: i.url as string, path: (i.path ?? null) as string | null }));
  return (
    <>
      <h1 className="text-2xl font-semibold">{p.name}</h1>
      <ProductForm
        categories={cats ?? []} brands={brands ?? []}
        initial={{
          id: p.id, name: p.name, slug: p.slug, categoryId: p.category_id ?? "", brandId: p.brand_id ?? "", description: p.description ?? "",
          specs: Object.entries((p.specs ?? {}) as Record<string, string>).map(([k, v]) => ({ k, v })),
          price: Number(p.price), salePrice: p.sale_price == null ? null : Number(p.sale_price), costPrice: Number(p.cost_price), sku: p.sku ?? "",
          stock: p.stock, space: p.space ?? [], isActive: p.is_active, isFeatured: p.is_featured, images,
        }}
      />
    </>
  );
}
