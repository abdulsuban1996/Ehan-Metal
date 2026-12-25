import { requireStaff } from "@/lib/admin";
import { MemoForm } from "./MemoForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "নতুন বিক্রি | এহান মেটাল" };

export default async function NewSale() {
  const { supabase } = await requireStaff();
  const [{ data: products }, { data: customers }] = await Promise.all([
    supabase.from("products").select("id,name,sku,price,sale_price,stock").eq("is_active", true).order("name"),
    supabase.from("customers").select("id,name,phone").order("name").limit(500),
  ]);
  return (
    <>
      <h1 className="text-2xl font-semibold">নতুন বিক্রি (মেমো)</h1>
      <MemoForm
        products={(products ?? []).map((p) => ({ id: p.id, name: p.name, sku: p.sku, price: Number(p.sale_price ?? p.price), stock: p.stock }))}
        customers={customers ?? []}
      />
    </>
  );
}
