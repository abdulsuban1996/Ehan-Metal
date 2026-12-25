import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// Server-side role check. Never trust a role sent from the client (PRD section 11).
export async function requireStaff(ownerOnly = false) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/admin");
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  const role = profile?.role as "customer" | "staff" | "owner" | undefined;
  if (role !== "staff" && role !== "owner") redirect("/");
  if (ownerOnly && role !== "owner") redirect("/admin");
  return { supabase, user, role };
}

export const STATUS_LABEL: Record<string, string> = {
  new: "নতুন", confirmed: "নিশ্চিত", processing: "প্রস্তুত হচ্ছে", shipped: "পাঠানো হয়েছে", delivered: "ডেলিভারি হয়েছে", cancelled: "বাতিল",
};
export const STATUS_STYLE: Record<string, string> = {
  new: "bg-amber-100 text-warning",
  confirmed: "bg-accent/15 text-accent",
  processing: "bg-accent/15 text-accent",
  shipped: "bg-accent/15 text-accent",
  delivered: "bg-green-100 text-success",
  cancelled: "bg-red-100 text-danger",
};
export const NEXT_STATUS: Record<string, { to: string; label: string } | undefined> = {
  new: { to: "confirmed", label: "অর্ডার নিশ্চিত করুন" },
  confirmed: { to: "processing", label: "প্রস্তুত করা শুরু করুন" },
  processing: { to: "shipped", label: "পাঠানো হয়েছে" },
  shipped: { to: "delivered", label: "ডেলিভারি হয়েছে" },
};
