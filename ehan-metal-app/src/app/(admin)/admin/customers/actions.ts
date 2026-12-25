"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/admin";
import { createAdminClient } from "@/lib/supabase/admin";

const bnMsg = (m: string, fallback: string) => (/[ঀ-৿]/.test(m) ? m : fallback);

export async function addCustomer(formData: FormData) {
  await requireStaff();
  const name = String(formData.get("name") ?? "").trim();
  if (name.length < 2) redirect("/admin/customers?error=" + encodeURIComponent("কাস্টমারের নাম লিখুন।"));
  const limit = String(formData.get("due_limit") ?? "").trim();
  await createAdminClient().from("customers").insert({
    name: name.slice(0, 100),
    phone: String(formData.get("phone") ?? "").trim().slice(0, 20) || null,
    address: String(formData.get("address") ?? "").trim().slice(0, 300) || null,
    due_limit: limit ? Number(limit) : null,
  });
  revalidatePath("/admin/customers");
  redirect("/admin/customers?ok=1");
}

export async function receivePayment(formData: FormData) {
  const { user } = await requireStaff();
  const id = String(formData.get("customer_id"));
  const { error } = await createAdminClient().rpc("record_customer_payment", {
    p_customer_id: id,
    p_amount: Number(formData.get("amount")),
    p_method: String(formData.get("method")),
    p_note: String(formData.get("note") ?? ""),
    p_order_id: String(formData.get("order_id") ?? "") || null,
    p_user_id: user.id,
  });
  if (error) redirect(`/admin/customers/${id}?error=` + encodeURIComponent(bnMsg(error.message, "পেমেন্ট সংরক্ষণ করা যায়নি।")));
  revalidatePath(`/admin/customers/${id}`);
  revalidatePath("/admin/customers");
  redirect(`/admin/customers/${id}?ok=1`);
}
