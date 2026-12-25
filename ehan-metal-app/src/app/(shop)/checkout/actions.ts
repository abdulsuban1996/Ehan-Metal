"use server";

import { headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

type Input = {
  items: { id: string; qty: number }[];
  name: string; phone: string; district: string; area: string; address: string; note: string;
};
type Result = { ok: true; token: string } | { ok: false; error: string };

// Best-effort per-instance rate limit. Replace with a shared store (e.g. Upstash) before heavy traffic.
const hits = new Map<string, number[]>();
function limited(key: string, max = 5, windowMs = 10 * 60 * 1000) {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  recent.push(now);
  hits.set(key, recent);
  return recent.length > max;
}

const toEnDigits = (s: string) => s.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)));

export async function placeOrder(input: Input): Promise<Result> {
  const phone = toEnDigits(input.phone).replace(/[\s-]/g, "");
  const name = input.name.trim();
  const address = input.address.trim();

  if (name.length < 2) return { ok: false, error: "আপনার নাম লিখুন।" };
  if (!/^(?:\+?88)?01[3-9]\d{8}$/.test(phone)) return { ok: false, error: "সঠিক মোবাইল নম্বর দিন (যেমন ০১৭XXXXXXXX)।" };
  if (!input.district) return { ok: false, error: "জেলা বেছে নিন।" };
  if (address.length < 6) return { ok: false, error: "পুরো ঠিকানা লিখুন।" };
  if (!Array.isArray(input.items) || input.items.length === 0 || input.items.length > 50)
    return { ok: false, error: "কার্ট খালি। পণ্য যোগ করে আবার চেষ্টা করুন।" };

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0] ?? "unknown";
  if (limited(`ip:${ip}`) || limited(`phone:${phone}`)) {
    return { ok: false, error: "অনেকবার চেষ্টা করা হয়েছে। কিছুক্ষণ পরে আবার চেষ্টা করুন।" };
  }

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return { ok: false, error: "অর্ডার নেওয়া এখনো চালু হয়নি। দয়া করে ফোন করে অর্ডার করুন।" };
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data, error } = await createAdminClient().rpc("place_order", {
    p_items: input.items.map((i) => ({ product_id: i.id, quantity: Math.floor(Number(i.qty)) })),
    p_name: name,
    p_phone: phone,
    p_district: input.district,
    p_area: input.area.trim().slice(0, 100),
    p_address: address.slice(0, 500),
    p_note: input.note.trim().slice(0, 500) || null,
    p_user_id: user?.id ?? null,
  });

  if (error) {
    // Business-rule errors (stock etc.) are written in Bangla inside the database function.
    const msg = /[ঀ-৿]/.test(error.message) ? error.message : "অর্ডার করা যায়নি। একটু পরে আবার চেষ্টা করুন।";
    return { ok: false, error: msg };
  }
  const row = Array.isArray(data) ? data[0] : data;
  return { ok: true, token: row.public_token };
}
