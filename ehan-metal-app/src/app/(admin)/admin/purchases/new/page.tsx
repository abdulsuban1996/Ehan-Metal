import { requireStaff } from "@/lib/admin";
import { PurchaseForm } from "./PurchaseForm";

export const dynamic = "force-dynamic";

export default async function NewPurchase({ searchParams }: { searchParams: Promise<{ supplier?: string }> }) {
  const sp = await searchParams;
  const { supabase } = await requireStaff(true);
  const [{ data: suppliers }, { data: products }] = await Promise.all([
    supabase.from("suppliers").select("id,name").order("name"),
    supabase.from("products").select("id,name,sku,cost_price").order("name"),
  ]);
  return (
    <>
      <h1 className="text-2xl font-semibold">নতুন ক্রয়</h1>
      <PurchaseForm suppliers={suppliers ?? []} products={(products ?? []).map((p) => ({ id: p.id, name: p.name, sku: p.sku, cost: Number(p.cost_price) }))} initialSupplier={sp.supplier ?? ""} />
    </>
  );
}
