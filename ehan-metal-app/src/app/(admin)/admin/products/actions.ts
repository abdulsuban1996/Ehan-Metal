"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/admin";
import { createAdminClient } from "@/lib/supabase/admin";

const bnMsg = (m: string, fallback: string) => (/[ঀ-৿]/.test(m) ? m : fallback);

// Step 1 of an image upload: hand the browser a one-time signed URL (no secret keys reach the client).
export async function getUploadUrl(fileName: string, contentType: string) {
  await requireStaff(true);
  if (!["image/jpeg", "image/png", "image/webp", "image/avif"].includes(contentType)) return { ok: false as const, error: "শুধু JPG, PNG, WebP বা AVIF ছবি দেওয়া যাবে।" };
  const ext = (fileName.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5) || "jpg";
  const path = `${new Date().getFullYear()}/${crypto.randomUUID()}.${ext}`;
  const sb = createAdminClient();
  const { data, error } = await sb.storage.from("product-images").createSignedUploadUrl(path);
  if (error || !data) return { ok: false as const, error: "ছবি আপলোডের লিংক তৈরি করা যায়নি।" };
  const { data: pub } = sb.storage.from("product-images").getPublicUrl(path);
  return { ok: true as const, path, token: data.token, url: pub.publicUrl };
}

export type ProductInput = {
  id?: string; name: string; slug: string; categoryId: string; brandId: string; description: string;
  specs: { k: string; v: string }[]; price: number; salePrice: number | null; costPrice: number; sku: string;
  stock: number; space: string[]; isActive: boolean; isFeatured: boolean;
  images: { url: string; path: string | null }[];
};

const slugify = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

export async function saveProduct(input: ProductInput): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const { user } = await requireStaff(true);
  const name = input.name.trim();
  if (name.length < 2) return { ok: false, error: "পণ্যের নাম লিখুন।" };
  if (!(input.price >= 0) || !Number.isFinite(input.price)) return { ok: false, error: "সঠিক দাম দিন।" };
  if (input.salePrice != null && (input.salePrice < 0 || input.salePrice >= input.price)) return { ok: false, error: "অফার দাম অবশ্যই মূল দামের চেয়ে কম হতে হবে।" };
  if (input.isActive && input.images.length === 0) return { ok: false, error: "চালু পণ্যে অন্তত একটি ছবি লাগবে। ছবি যোগ করুন অথবা পণ্যটি বন্ধ রাখুন।" };

  let slug = slugify(input.slug) || slugify(input.sku) || slugify(name);
  if (!slug) slug = `product-${Date.now().toString(36)}`;

  const specs = Object.fromEntries(input.specs.filter((s) => s.k.trim() && s.v.trim()).map((s) => [s.k.trim(), s.v.trim()]));
  const row = {
    name, slug, category_id: input.categoryId || null, brand_id: input.brandId || null,
    description: input.description.trim() || null, specs, price: input.price, sale_price: input.salePrice,
    cost_price: input.costPrice || 0, sku: input.sku.trim() || null, space: input.space,
    is_active: input.isActive, is_featured: input.isFeatured,
  };

  const sb = createAdminClient();
  let id = input.id;
  if (id) {
    const { error } = await sb.from("products").update(row).eq("id", id);
    if (error) return { ok: false, error: error.code === "23505" ? "এই স্লাগ বা SKU আগে থেকেই আছে। অন্যটি দিন।" : "পণ্য সংরক্ষণ করা যায়নি।" };
  } else {
    const { data, error } = await sb.from("products").insert({ ...row, stock: 0 }).select("id").single();
    if (error || !data) return { ok: false, error: error?.code === "23505" ? "এই স্লাগ বা SKU আগে থেকেই আছে। অন্যটি দিন।" : "পণ্য সংরক্ষণ করা যায়নি।" };
    id = data.id;
    if (input.stock > 0) {
      const { error: se } = await sb.rpc("adjust_stock", { p_product_id: id, p_change: Math.floor(input.stock), p_reason: "correction", p_user_id: user.id });
      if (se) return { ok: false, error: bnMsg(se.message, "প্রাথমিক স্টক বসানো যায়নি।") };
    }
  }

  await sb.from("product_images").delete().eq("product_id", id!);
  if (input.images.length) {
    await sb.from("product_images").insert(input.images.map((im, i) => ({ product_id: id!, url: im.url, path: im.path, sort_order: i })));
  }
  revalidatePath("/admin/products");
  revalidatePath("/products");
  revalidatePath("/");
  return { ok: true, id: id! };
}

export async function archiveProduct(formData: FormData) {
  await requireStaff(true);
  const id = String(formData.get("id"));
  const active = String(formData.get("active")) === "1";
  await createAdminClient().from("products").update({ is_active: active }).eq("id", id);
  revalidatePath("/admin/products");
  revalidatePath("/products");
  redirect("/admin/products");
}
