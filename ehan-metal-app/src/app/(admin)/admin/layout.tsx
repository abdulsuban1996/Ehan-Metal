import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

const links = [
  { href: "/admin", label: "ড্যাশবোর্ড" },
  { href: "/admin/orders", label: "অর্ডার" },
  { href: "/admin/sales/new", label: "নতুন বিক্রি (মেমো)" },
  { href: "/admin/products", label: "প্রোডাক্ট" },
  { href: "/admin/categories", label: "ক্যাটাগরি ও ব্র্যান্ড" },
  { href: "/admin/stock", label: "স্টক" },
  { href: "/admin/customers", label: "কাস্টমার ও বাকি" },
  { href: "/admin/suppliers", label: "সাপ্লায়ার ও ক্রয়", owner: true },
  { href: "/admin/expenses", label: "খরচ", owner: true },
  { href: "/admin/reports", label: "রিপোর্ট", owner: true },
  { href: "/admin/settings", label: "সেটিংস", owner: true },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = user
    ? await supabase.from("profiles").select("role").eq("id", user.id).single()
    : { data: null };
  const isOwner = profile?.role === "owner";

  return (
    <div className="min-h-screen md:flex">
      <aside className="bg-ink text-paper md:w-64 md:shrink-0 print:hidden">
        <details className="md:open md:block" open>
          <summary className="flex h-14 cursor-pointer items-center px-4 font-display text-xl tracking-[0.2em] uppercase md:pointer-events-none">
            Ehan Metal
          </summary>
          <nav aria-label="অ্যাডমিন মেনু" className="pb-4">
            {links
              .filter((l) => !l.owner || isOwner)
              .map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className="flex h-11 items-center border-l-2 border-transparent px-4 text-sm hover:border-accent hover:text-accent"
                >
                  {l.label}
                </Link>
              ))}
          </nav>
        </details>
      </aside>
      <div className="flex-1 bg-paper p-4 md:p-8 print:bg-white print:p-0">{children}</div>
    </div>
  );
}
