import { requireStaff } from "@/lib/admin";
import { ProductForm } from "../ProductForm";

export const dynamic = "force-dynamic";

export default async function NewProduct() {
  const { supabase } = await requireStaff(true);
  const [{ data: cats }, { data: brands }] = await Promise.all([
    supabase.from("categories").select("id,name").order("sort_order"),
    supabase.from("brands").select("id,name").order("name"),
  ]);
  return (
    <>
      <h1 className="text-2xl font-semibold">নতুন প্রোডাক্ট</h1>
      <ProductForm categories={cats ?? []} brands={brands ?? []} />
    </>
  );
}
