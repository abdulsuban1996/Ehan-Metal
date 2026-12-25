"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/admin";
import { createAdminClient } from "@/lib/supabase/admin";

const bnMsg = (m: string, fallback: string) => (/[ঀ-৿]/.test(m) ? m : fallback);

export async function addSupplier(formData: FormData) {
  await requireStaff(true);
  const name = String(formData.get("name") ?? "").trim();
  if (name.length < 2) redirect("/admin/suppliers?error=" + encodeURIComponent("সাপ্লায়ারের নাম লিখুন।"));
  await createAdminClient().from("suppliers").insert({
    name: name.slice(0, 100),
    phone: String(formData.get("phone") ?? "").trim().slice(0, 20) || null,
    address: String(formData.get("address") ?? "").trim().slice(0, 300) || null,
    note: String(formData.get("note") ?? "").trim().slice(0, 300) || null,
  });
  revalidatePath("/admin/suppliers");
  redirect("/admin/suppliers?ok=1");
}

export async function paySupplier(formData: FormData) {
  await requireStaff(true);
  const id = String(formData.get("supplier_id"));
  const { error } = await createAdminClient().rpc("record_supplier_payment", {
    p_supplier_id: id, p_amount: Number(formData.get("amount")),
    p_method: String(formData.get("method") ?? ""), p_note: String(formData.get("note") ?? ""),
  });
  if (error) redirect(`/admin/suppliers/${id}?error=` + encodeURIComponent(bnMsg(error.message, "পেমেন্ট সংরক্ষণ করা যায়নি।")));
  revalidatePath(`/admin/suppliers/${id}`);
  redirect(`/admin/suppliers/${id}?ok=1`);
}

export async function cancelPurchase(formData: FormData) {
  const { user } = await requireStaff(true);
  const sid = String(formData.get("supplier_id"));
  const { error } = await createAdminClient().rpc("cancel_purchase", { p_purchase_id: String(formData.get("purchase_id")), p_user_id: user.id });
  if (error) redirect(`/admin/suppliers/${sid}?error=` + encodeURIComponent(bnMsg(error.message, "ক্রয় বাতিল করা যায়নি।")));
  revalidatePath(`/admin/suppliers/${sid}`);
  revalidatePath("/admin/stock");
  redirect(`/admin/suppliers/${sid}?ok=1`);
}

type PurchaseInput = {
  supplierId: string; date: string; paid: number; method: string; note: string; updateCost: boolean;
  items: { id: string; qty: number; cost: number }[];
};
export async function createPurchase(input: PurchaseInput): Promise<{ ok: true } | { ok: false; error: string }> {
  const { user } = await requireStaff(true);
  if (!input.supplierId) return { ok: false, error: "সাপ্লায়ার বেছে নিন।" };
  if (!input.items?.length) return { ok: false, error: "অন্তত একটি পণ্য যোগ করুন।" };
  const { error } = await createAdminClient().rpc("create_purchase", {
    p_supplier_id: input.supplierId, p_date: input.date || null,
    p_items: input.items.map((i) => ({ product_id: i.id, quantity: Math.floor(i.qty), cost_price: i.cost })),
    p_paid: Number(input.paid) || 0, p_method: ["cash", "bkash", "bank"].includes(input.method) ? input.method : "cash",
    p_note: input.note.slice(0, 300), p_update_cost: !!input.updateCost, p_user_id: user.id,
  });
  if (error) return { ok: false, error: bnMsg(error.message, "ক্রয় সংরক্ষণ করা যায়নি।") };
  revalidatePath("/admin/suppliers");
  revalidatePath("/admin/stock");
  return { ok: true };
}
