import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

// All report dates are in Bangladesh time (UTC+6).
export const bdStart = (d: string) => `${d}T00:00:00+06:00`;
export const bdEnd = (d: string) => `${d}T23:59:59.999+06:00`;
export function bdToday() {
  return new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 10);
}

type Item = { quantity: number; price_snapshot: number; cost_snapshot: number; name_snapshot: string; products: { categories: { name: string } | null } | null };
export type ReportOrder = {
  id: string; order_no: string; created_at: string; customer_name: string; phone: string; source: string; status: string;
  subtotal: number; discount: number; delivery_charge: number; total: number; paid_amount: number; due_amount: number; order_items: Item[];
};

export async function buildReport(sb: SupabaseClient, from: string, to: string) {
  const [orders, payments, purchases, supPays, expenses, threshold] = await Promise.all([
    sb.from("orders")
      .select("id,order_no,created_at,customer_name,phone,source,status,subtotal,discount,delivery_charge,total,paid_amount,due_amount,order_items(quantity,price_snapshot,cost_snapshot,name_snapshot,products(categories(name)))")
      .gte("created_at", bdStart(from)).lte("created_at", bdEnd(to)).neq("status", "cancelled")
      .order("created_at").limit(5000),
    sb.from("payments").select("amount,method,order_id,created_at").gte("created_at", bdStart(from)).lte("created_at", bdEnd(to)),
    sb.from("purchases").select("total,paid_amount").eq("status", "active").gte("purchase_date", from).lte("purchase_date", to),
    sb.from("supplier_payments").select("amount").gte("created_at", bdStart(from)).lte("created_at", bdEnd(to)),
    sb.from("expenses").select("amount,category").gte("expense_date", from).lte("expense_date", to),
    sb.from("settings").select("value").eq("key", "low_stock_threshold").maybeSingle(),
  ]);
  const { data: low } = await sb.from("products").select("name,stock").eq("is_active", true).lte("stock", Number(threshold.data?.value ?? 5)).order("stock");

  const list = (orders.data ?? []) as unknown as ReportOrder[];
  const n = (v: unknown) => Number(v) || 0;
  const sum = <T,>(a: T[] | null | undefined, f: (x: T) => number) => (a ?? []).reduce((s, x) => s + f(x), 0);

  const sales = sum(list, (o) => n(o.total));
  const deliveryCharges = sum(list, (o) => n(o.delivery_charge));
  const discount = sum(list, (o) => n(o.discount));
  const cost = sum(list, (o) => sum(o.order_items, (i) => n(i.cost_snapshot) * i.quantity));
  const grossProfit = sales - deliveryCharges - cost;

  // Money in: payments recorded (counter sales, due collections) + web COD orders delivered (paid on delivery).
  const paymentsIn = sum(payments.data, (p) => n(p.amount));
  const codCollected = sum(list.filter((o) => o.source === "web" && o.status === "delivered"), (o) => n(o.total));
  const dueCreated = sum(list.filter((o) => o.source === "manual"), (o) => n(o.due_amount));
  const saleOrderIds = new Set(list.map((o) => o.id));
  const duesCollected = sum((payments.data ?? []).filter((p) => !p.order_id || !saleOrderIds.has(p.order_id)), (p) => n(p.amount));

  const purchaseTotal = sum(purchases.data, (p) => n(p.total));
  const supplierPaid = sum(supPays.data, (p) => n(p.amount));
  const expenseTotal = sum(expenses.data, (e) => n(e.amount));

  const byDay = new Map<string, number>();
  for (const o of list) {
    const d = new Date(new Date(o.created_at).getTime() + 6 * 3600 * 1000).toISOString().slice(0, 10);
    byDay.set(d, (byDay.get(d) ?? 0) + n(o.total));
  }
  const days: { day: string; total: number }[] = [];
  for (let d = new Date(`${from}T00:00:00Z`); d <= new Date(`${to}T00:00:00Z`) && days.length < 92; d.setUTCDate(d.getUTCDate() + 1)) {
    const k = d.toISOString().slice(0, 10);
    days.push({ day: k, total: byDay.get(k) ?? 0 });
  }

  const prod = new Map<string, { qty: number; total: number }>();
  const cat = new Map<string, number>();
  for (const o of list) for (const i of o.order_items) {
    const p = prod.get(i.name_snapshot) ?? { qty: 0, total: 0 };
    p.qty += i.quantity; p.total += n(i.price_snapshot) * i.quantity;
    prod.set(i.name_snapshot, p);
    const c = i.products?.categories?.name ?? "অন্যান্য";
    cat.set(c, (cat.get(c) ?? 0) + n(i.price_snapshot) * i.quantity);
  }

  return {
    orders: list,
    figures: {
      orderCount: list.length, sales, discount, deliveryCharges, cost, grossProfit,
      paymentsIn, codCollected, cashIn: paymentsIn + codCollected, dueCreated, duesCollected,
      purchaseTotal, supplierPaid, expenseTotal, netProfit: grossProfit - expenseTotal,
    },
    days,
    topProducts: [...prod.entries()].map(([name, v]) => ({ name, ...v })).sort((a, b) => b.total - a.total).slice(0, 10),
    byCategory: [...cat.entries()].map(([name, total]) => ({ name, total })).sort((a, b) => b.total - a.total),
    lowStock: low ?? [],
  };
}
