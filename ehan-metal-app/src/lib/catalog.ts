export type Category = { id: string; name: string; slug: string; image_url: string | null };
export type Brand = { id: string; name: string; slug: string };
export type Product = {
  id: string; name: string; slug: string; description: string | null;
  specs: Record<string, string>; price: number; sale_price: number | null;
  stock: number; brand: Brand | null; category: Category | null;
  images: string[]; is_featured: boolean;
};

const bn = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
export const toBn = (s: string | number) => String(s).replace(/\d/g, (d) => bn[+d]);
export const taka = (n: number) => "৳" + toBn(n.toLocaleString("en-IN"));

export const hasSupabase = () => !!process.env.NEXT_PUBLIC_SUPABASE_URL && !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// ---- demo data, used only until Supabase is connected ----
const cats: Category[] = [
  { id: "c1", name: "কমোড", slug: "commode", image_url: null },
  { id: "c2", name: "বেসিন", slug: "basin", image_url: null },
  { id: "c3", name: "ট্যাপ ও শাওয়ার", slug: "tap-shower", image_url: null },
  { id: "c4", name: "বাথটাব", slug: "bathtub", image_url: null },
  { id: "c5", name: "এক্সেসরিজ", slug: "accessories", image_url: null },
];
const demoBrand: Brand = { id: "b1", name: "Ehan", slug: "ehan" };
const demo: Product[] = [
  ["Wall Hung Commode", 0, 18500, null, 8], ["One-Piece Commode", 0, 24500, 22000, 3], ["Pedestal Basin", 1, 6800, null, 12],
  ["Counter Top Basin", 1, 9200, null, 0], ["Rain Shower Set", 2, 12500, 11000, 6], ["Basin Mixer Tap", 2, 3800, null, 20],
  ["Freestanding Bathtub", 3, 78000, null, 2], ["Towel Rail", 4, 2400, null, 15],
].map(([name, ci, price, sale, stock], i) => ({
  id: `p${i}`, name: name as string, slug: (name as string).toLowerCase().replace(/[^a-z]+/g, "-"),
  description: "প্রিমিয়াম মানের স্যানিটারি পণ্য। ওয়ারেন্টিসহ।",
  specs: { উপাদান: "সিরামিক", ওয়ারেন্টি: "২ বছর", রং: "সাদা" },
  price: price as number, sale_price: sale as number | null, stock: stock as number,
  brand: demoBrand, category: cats[ci as number], images: [], is_featured: i < 4,
}));

type Filters = { space?: string; category?: string; brand?: string; min?: number; max?: number; inStock?: boolean; sort?: string; page?: number };
export const PAGE_SIZE = 12;

export async function getCategories(): Promise<Category[]> {
  if (!hasSupabase()) return cats;
  const { createClient } = await import("@/lib/supabase/server");
  const { data } = await (await createClient()).from("categories").select("id,name,slug,image_url").eq("is_active", true).order("sort_order");
  return data ?? [];
}

export async function getBrands(): Promise<Brand[]> {
  if (!hasSupabase()) return [demoBrand];
  const { createClient } = await import("@/lib/supabase/server");
  const { data } = await (await createClient()).from("brands").select("id,name,slug").order("name");
  return data ?? [];
}

const SELECT = "id,name,slug,description,specs,price,sale_price,stock,is_featured,space,brand:brands(id,name,slug),category:categories(id,name,slug,image_url),product_images(url,sort_order)";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const shape = (r: any): Product => ({
  ...r,
  price: Number(r.price), sale_price: r.sale_price == null ? null : Number(r.sale_price),
  images: (r.product_images ?? []).sort((a: { sort_order: number }, b: { sort_order: number }) => a.sort_order - b.sort_order).map((i: { url: string }) => i.url),
});

export async function getProducts(f: Filters = {}): Promise<{ items: Product[]; total: number }> {
  const page = Math.max(1, f.page ?? 1);
  if (!hasSupabase()) {
    let l = demo.filter((p) => (!f.space || true) && (!f.category || p.category?.slug === f.category) && (!f.inStock || p.stock > 0)
      && (f.min == null || (p.sale_price ?? p.price) >= f.min) && (f.max == null || (p.sale_price ?? p.price) <= f.max));
    if (f.sort === "price_asc") l = [...l].sort((a, b) => a.price - b.price);
    if (f.sort === "price_desc") l = [...l].sort((a, b) => b.price - a.price);
    return { items: l.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), total: l.length };
  }
  const { createClient } = await import("@/lib/supabase/server");
  const sb = await createClient();
  let q = sb.from("products").select(f.category ? SELECT.replace("category:categories(", "category:categories!inner(") : SELECT, { count: "exact" }).eq("is_active", true);
  if (f.category) q = q.eq("category.slug", f.category);
  if (f.space) q = q.contains("space", [f.space]);
  if (f.inStock) q = q.gt("stock", 0);
  if (f.min != null) q = q.gte("price", f.min);
  if (f.max != null) q = q.lte("price", f.max);
  q = f.sort === "price_asc" ? q.order("price") : f.sort === "price_desc" ? q.order("price", { ascending: false }) : q.order("created_at", { ascending: false });
  const { data, count } = await q.range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  return { items: (data ?? []).map(shape), total: count ?? 0 };
}

export async function getProduct(slug: string): Promise<Product | null> {
  if (!hasSupabase()) return demo.find((p) => p.slug === slug) ?? null;
  const { createClient } = await import("@/lib/supabase/server");
  const { data } = await (await createClient()).from("products").select(SELECT).eq("slug", slug).eq("is_active", true).maybeSingle();
  return data ? shape(data) : null;
}

export async function getFeatured(): Promise<Product[]> {
  if (!hasSupabase()) return demo.filter((p) => p.is_featured);
  const { createClient } = await import("@/lib/supabase/server");
  const { data } = await (await createClient()).from("products").select(SELECT).eq("is_active", true).eq("is_featured", true).limit(8);
  return (data ?? []).map(shape);
}
