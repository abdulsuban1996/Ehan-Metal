"use server";

import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/admin";
import { createAdminClient } from "@/lib/supabase/admin";

export async function changeStatus(formData: FormData) {
  const { user } = await requireStaff();
  const id = String(formData.get("id"));
  const status = String(formData.get("status"));
  if (!["confirmed", "processing", "shipped", "delivered", "cancelled"].includes(status)) return;
  const { error } = await createAdminClient().rpc("set_order_status", { p_order_id: id, p_status: status, p_user_id: user.id });
  if (error) throw new Error(error.message);
  revalidatePath(`/admin/orders/${id}`);
  revalidatePath("/admin/orders");
  revalidatePath("/admin");
}

export async function saveNote(formData: FormData) {
  await requireStaff();
  const id = String(formData.get("id"));
  const note = String(formData.get("note") ?? "").slice(0, 1000);
  await createAdminClient().from("orders").update({ internal_note: note || null }).eq("id", id);
  revalidatePath(`/admin/orders/${id}`);
}
