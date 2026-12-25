"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/admin";
import { createAdminClient } from "@/lib/supabase/admin";

export async function addExpense(formData: FormData) {
  const { user } = await requireStaff(true);
  const title = String(formData.get("title") ?? "").trim();
  const amount = Number(formData.get("amount"));
  if (title.length < 2 || !(amount > 0)) redirect("/admin/expenses?error=" + encodeURIComponent("বিবরণ ও সঠিক টাকার পরিমাণ দিন।"));
  await createAdminClient().from("expenses").insert({
    title: title.slice(0, 120), amount, category: String(formData.get("category") ?? "") || null,
    expense_date: String(formData.get("date") || new Date().toISOString().slice(0, 10)), created_by: user.id,
  });
  revalidatePath("/admin/expenses");
  redirect("/admin/expenses?ok=1");
}

export async function deleteExpense(formData: FormData) {
  await requireStaff(true);
  await createAdminClient().from("expenses").delete().eq("id", String(formData.get("id")));
  revalidatePath("/admin/expenses");
  redirect("/admin/expenses");
}
