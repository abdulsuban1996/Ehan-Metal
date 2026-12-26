import { requireStaff } from "@/lib/admin";
import { addBrand, addCategory, toggleCategory } from "./actions";

export const dynamic = "force-dynamic";

export default async function Categories({ searchParams }: { searchParams: Promise<{ error?: string; ok?: string }> }) {
  const sp = await searchParams;
  const { supabase } = await requireStaff(true);
  const [{ data: cats }, { data: brands }] = await Promise.all([
    supabase.from("categories").select("id,name,slug,is_active,sort_order").order("sort_order"),
    supabase.from("brands").select("id,name,slug").order("name"),
  ]);
  const input = "h-11 border border-stone bg-surface px-3 text-sm";

  return (
    <>
      <h1 className="text-2xl font-semibold">ক্যাটাগরি ও ব্র্যান্ড</h1>
      {sp.error && <p role="alert" className="mt-4 border border-danger bg-red-50 p-3 text-sm text-danger">{sp.error}</p>}
      {sp.ok && <p role="status" className="mt-4 border border-success bg-green-50 p-3 text-sm text-success">সংরক্ষণ হয়েছে।</p>}

      <div className="mt-6 grid gap-8 lg:grid-cols-2">
        <section>
          <h2 className="font-medium">ক্যাটাগরি</h2>
          <ul className="mt-3 divide-y divide-stone border border-stone bg-surface text-sm">
            {(cats ?? []).map((c) => (
              <li key={c.id} className={`flex items-center justify-between gap-3 p-3 ${c.is_active ? "" : "opacity-60"}`}>
                <span>{c.name} <span className="text-xs text-muted">/{c.slug}</span></span>
                <form action={toggleCategory}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="active" value={c.is_active ? "0" : "1"} />
                  <button className="h-11 px-3 text-muted hover:text-ink">{c.is_active ? "লুকান" : "দেখান"}</button></form>
              </li>
            ))}
          </ul>
          <form action={addCategory} className="mt-3 grid gap-2 border border-stone bg-surface p-3 sm:grid-cols-2">
            <input name="name" required placeholder="নাম (বাংলা)" className={input} />
            <input name="slug" placeholder="স্লাগ (ইংরেজি)" className={input} />
            <input name="image_url" placeholder="ছবির লিংক (ঐচ্ছিক)" className={`${input} sm:col-span-2`} />
            <input name="sort_order" type="number" placeholder="ক্রম" className={input} />
            <button className="h-11 bg-accent font-medium text-ink">ক্যাটাগরি যোগ করুন</button>
          </form>
        </section>
        <section>
          <h2 className="font-medium">ব্র্যান্ড</h2>
          <ul className="mt-3 divide-y divide-stone border border-stone bg-surface text-sm">
            {(brands ?? []).map((b) => <li key={b.id} className="p-3">{b.name} <span className="text-xs text-muted">/{b.slug}</span></li>)}
          </ul>
          <form action={addBrand} className="mt-3 grid gap-2 border border-stone bg-surface p-3 sm:grid-cols-2">
            <input name="name" required placeholder="নাম" className={input} />
            <input name="slug" placeholder="স্লাগ (ইংরেজি)" className={input} />
            <button className="h-11 bg-accent font-medium text-ink sm:col-span-2">ব্র্যান্ড যোগ করুন</button>
          </form>
        </section>
      </div>
    </>
  );
}
