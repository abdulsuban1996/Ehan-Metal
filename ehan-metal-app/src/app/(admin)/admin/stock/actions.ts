"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/admin";
import { createAdminClient } from "@/lib/supabase/admin";

export async function adjust(formData: FormData) {
  const { user } = await requireStaff();
  const id = String(formData.get("id"));
  const change = Math.trunc(Number(formData.get("change")));
  const reason = String(formData.get("reason"));
  const { error } = await createAdminClient().rpc("adjust_stock", { p_product_id: id, p_change: change, p_reason: reason, p_user_id: user.id });
  if (error) {
    const msg = /[ঀ-৿]/.test(error.message) ? error.message : "স্টক বদলানো যায়নি।";
    redirect(`/admin/stock?error=${encodeURIComponent(msg)}`);
  }
  revalidatePath("/admin/stock");
  revalidatePath("/admin");
  redirect("/admin/stock?ok=1");
}
