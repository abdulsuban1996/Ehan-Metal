"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/admin";
import { createAdminClient } from "@/lib/supabase/admin";

const slugify = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const back = (kind: "error" | "ok", msg = "1") => redirect(`/admin/categories?${kind}=${encodeURIComponent(msg)}`);

export async function addCategory(formData: FormData) {
  await requireStaff(true);
  const name = String(formData.get("name") ?? "").trim();
  const slug = slugify(String(formData.get("slug") ?? "")) || slugify(name);
  if (!name || !slug) back("error", "নাম ও ইংরেজি স্লাগ (যেমন: commode) দিন।");
  const { error } = await createAdminClient().from("categories").insert({
    name, slug, image_url: String(formData.get("image_url") ?? "").trim() || null, sort_order: Number(formData.get("sort_order")) || 0,
  });
  if (error) back("error", error.code === "23505" ? "এই স্লাগ আগে থেকেই আছে।" : "ক্যাটাগরি যোগ করা যায়নি।");
  revalidatePath("/"); revalidatePath("/products");
  back("ok");
}

export async function addBrand(formData: FormData) {
  await requireStaff(true);
  const name = String(formData.get("name") ?? "").trim();
  const slug = slugify(String(formData.get("slug") ?? "")) || slugify(name);
  if (!name || !slug) back("error", "নাম ও ইংরেজি স্লাগ দিন।");
  const { error } = await createAdminClient().from("brands").insert({ name, slug });
  if (error) back("error", error.code === "23505" ? "এই স্লাগ আগে থেকেই আছে।" : "ব্র্যান্ড যোগ করা যায়নি।");
  back("ok");
}

export async function toggleCategory(formData: FormData) {
  await requireStaff(true);
  await createAdminClient().from("categories").update({ is_active: String(formData.get("active")) === "1" }).eq("id", String(formData.get("id")));
  revalidatePath("/"); revalidatePath("/products");
  redirect("/admin/categories");
}
