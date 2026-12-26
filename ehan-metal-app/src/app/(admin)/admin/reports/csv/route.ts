import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { buildReport, bdToday } from "@/lib/reports";

const valid = (d: string | null) => (d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : null);
const cell = (v: unknown) => {
  const s = String(v ?? "");
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s; // avoid spreadsheet formula injection
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return new NextResponse("Unauthorized", { status: 401 });
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "owner") return new NextResponse("Forbidden", { status: 403 });

  const url = new URL(request.url);
  const from = valid(url.searchParams.get("from")) ?? bdToday();
  const to = valid(url.searchParams.get("to")) ?? from;
  const r = await buildReport(supabase, from, to);

  const head = ["Order no", "Date", "Customer", "Phone", "Source", "Status", "Subtotal", "Discount", "Delivery", "Total", "Paid", "Due", "Cost", "Items"];
  const rows = r.orders.map((o) => [
    o.order_no, new Date(o.created_at).toISOString(), o.customer_name, o.phone, o.source, o.status,
    o.subtotal, o.discount, o.delivery_charge, o.total, o.paid_amount, o.due_amount,
    o.order_items.reduce((s, i) => s + Number(i.cost_snapshot) * i.quantity, 0),
    o.order_items.map((i) => `${i.name_snapshot} x${i.quantity}`).join("; "),
  ]);
  const f = r.figures;
  const summary = [
    [], ["Summary"], ["Sales", f.sales], ["Orders", f.orderCount], ["Cash in", f.cashIn], ["New dues", f.dueCreated],
    ["Dues collected", f.duesCollected], ["Purchases", f.purchaseTotal], ["Expenses", f.expenseTotal],
    ["Gross profit (est.)", f.grossProfit], ["Net profit (est.)", f.netProfit],
  ];
  const csv = "\uFEFF" + [head, ...rows, ...summary].map((r) => r.map(cell).join(",")).join("\r\n");
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="ehan-metal-report-${from}_${to}.csv"`,
    },
  });
}
