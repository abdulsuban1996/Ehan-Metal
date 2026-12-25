"use server";

import { requireStaff } from "@/lib/admin";
import { createAdminClient } from "@/lib/supabase/admin";

type Input = {
  items: { id: string; qty: number; price: number }[];
  customerId: string; name: string; phone: string; address: string;
  discount: number; paid: number; method: string;
};
type Result = { ok: true; orderId: string } | { ok: false; error: string };

export async function createSale(input: Input): Promise<Result> {
  const { user } = await requireStaff();
  if (!input.items?.length) return { ok: false, error: "অন্তত একটি পণ্য যোগ করুন।" };
  if (input.items.some((i) => !Number.isFinite(i.qty) || i.qty < 1 || !Number.isFinite(i.price) || i.price < 0))
    return { ok: false, error: "পরিমাণ বা দাম সঠিক নয়।" };

  const { data, error } = await createAdminClient().rpc("create_manual_sale", {
    p_items: input.items.map((i) => ({ product_id: i.id, quantity: Math.floor(i.qty), price: i.price })),
    p_customer_id: input.customerId || null,
    p_name: input.name.slice(0, 100), p_phone: input.phone.slice(0, 20), p_address: input.address.slice(0, 300),
    p_discount: Number(input.discount) || 0, p_paid: Number(input.paid) || 0,
    p_method: ["cash", "bkash", "bank"].includes(input.method) ? input.method : "cash",
    p_user_id: user.id,
  });
  if (error) return { ok: false, error: /[ঀ-৿]/.test(error.message) ? error.message : "বিক্রি সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।" };
  const row = Array.isArray(data) ? data[0] : data;
  return { ok: true, orderId: row.order_id };
}
