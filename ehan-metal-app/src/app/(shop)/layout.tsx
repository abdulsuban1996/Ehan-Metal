import Link from "next/link";

const nav = [
  { href: "/products", label: "প্রোডাক্ট" },
  { href: "/about", label: "আমাদের সম্পর্কে" },
  { href: "/contact", label: "যোগাযোগ" },
  { href: "/showroom", label: "শোরুম" },
];

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="bg-ink text-paper">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Link href="/" className="font-display text-2xl tracking-[0.2em] uppercase">
            Ehan Metal
          </Link>
          <nav aria-label="প্রধান মেনু" className="hidden gap-6 md:flex">
            {nav.map((n) => (
              <Link key={n.href} href={n.href} className="py-2 text-sm hover:text-accent">
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-1">
            <Link href="/search" className="grid h-11 min-w-11 place-items-center text-sm hover:text-accent">
              খুঁজুন
            </Link>
            <Link href="/cart" className="grid h-11 min-w-11 place-items-center text-sm hover:text-accent">
              কার্ট
            </Link>
          </div>
        </div>
      </header>
      <main>{children}</main>
      <footer className="mt-24 bg-ink text-paper">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 md:grid-cols-3">
          <div>
            <p className="font-display text-2xl tracking-[0.2em] uppercase">Ehan Metal</p>
            <p className="mt-3 text-sm text-stone">খাঁটি পণ্য, ওয়ারেন্টি ও নির্ভরযোগ্য ডেলিভারি।</p>
          </div>
          <ul className="space-y-1 text-sm">
            {nav.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className="inline-block py-2 hover:text-accent">
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
          <p className="text-sm text-stone">শোরুমের ঠিকানা ও ফোন নম্বর সেটিংস থেকে যোগ করা হবে।</p>
        </div>
      </footer>
    </>
  );
}
