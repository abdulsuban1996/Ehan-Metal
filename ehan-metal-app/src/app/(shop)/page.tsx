import Link from "next/link";

export default function Home() {
  return (
    <>
      <section className="bg-ink-soft text-paper">
        <div className="mx-auto flex min-h-[70vh] max-w-6xl flex-col justify-center px-4 py-16">
          <h1 className="font-display text-5xl font-light leading-tight md:text-[56px]">
            আপনার বাথরুমের জন্য
            <br />
            সেরা সংগ্রহ
          </h1>
          <p className="mt-4 max-w-md text-stone">কমোড, বেসিন, ট্যাপ ও শাওয়ার — খাঁটি পণ্য, ওয়ারেন্টিসহ।</p>
          <Link
            href="/products"
            className="mt-8 inline-flex h-12 w-fit items-center bg-accent px-8 font-medium text-ink hover:opacity-90"
          >
            প্রোডাক্ট দেখুন
          </Link>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-4 py-20">
        <p className="text-muted">ক্যাটাগরি ও ফিচার্ড প্রোডাক্ট ক্যাটালগ ধাপে যোগ হবে।</p>
      </section>
    </>
  );
}
