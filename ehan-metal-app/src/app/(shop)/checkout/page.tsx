import { createClient } from "@/lib/supabase/server";
import { CheckoutForm } from "./CheckoutForm";

export const metadata = { title: "চেকআউট | এহান মেটাল" };

export default async function Checkout() {
  const supabase = await createClient().catch(() => null);
  let cfg = { inside_city: 100, outside_city: 200, inside_district: "ঢাকা", free_above: null as number | null };
  if (supabase && process.env.NEXT_PUBLIC_SUPABASE_URL) {
    const { data } = await supabase.from("settings").select("value").eq("key", "delivery").maybeSingle();
    if (data?.value) cfg = { ...cfg, ...data.value };
  }
  return <CheckoutForm cfg={cfg} />;
}
