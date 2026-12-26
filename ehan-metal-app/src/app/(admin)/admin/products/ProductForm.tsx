"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { getUploadUrl, saveProduct, type ProductInput } from "./actions";

type Opt = { id: string; name: string };
const SPACES = [["washroom", "ওয়াশরুম"], ["kitchen", "কিচেন"], ["commercial", "কমার্শিয়াল"]];
const empty: ProductInput = {
  name: "", slug: "", categoryId: "", brandId: "", description: "", specs: [{ k: "", v: "" }], price: 0, salePrice: null,
  costPrice: 0, sku: "", stock: 0, space: [], isActive: true, isFeatured: false, images: [],
};

export function ProductForm({ categories, brands, initial }: { categories: Opt[]; brands: Opt[]; initial?: ProductInput }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [f, setF] = useState<ProductInput>(initial ?? empty);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const editing = !!initial?.id;
  const set = <K extends keyof ProductInput>(k: K, v: ProductInput[K]) => setF((p) => ({ ...p, [k]: v }));

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setError("");
    setUploading(true);
    const sb = createClient();
    const added: { url: string; path: string }[] = [];
    for (const file of Array.from(files)) {
      if (file.size > 5 * 1024 * 1024) { setError(`"${file.name}" ৫ MB-এর বেশি। ছোট ছবি দিন (প্রস্তাবিত: ১২০০ px বর্গাকার)।`); continue; }
      const u = await getUploadUrl(file.name, file.type);
      if (!u.ok) { setError(u.error); continue; }
      const { error } = await sb.storage.from("product-images").uploadToSignedUrl(u.path, u.token, file, { contentType: file.type });
      if (error) { setError("ছবি আপলোড হয়নি। আবার চেষ্টা করুন।"); continue; }
      added.push({ url: u.url, path: u.path });
    }
    setF((p) => ({ ...p, images: [...p.images, ...added] }));
    setUploading(false);
    if (fileRef.current) fileRef.current.value = "";
  }
  const move = (i: number, d: number) => setF((p) => {
    const a = [...p.images]; const j = i + d; if (j < 0 || j >= a.length) return p;
    [a[i], a[j]] = [a[j], a[i]]; return { ...p, images: a };
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    start(async () => {
      const res = await saveProduct({ ...f, id: initial?.id });
      if (!res.ok) return setError(res.error);
      router.push("/admin/products");
      router.refresh();
    });
  }

  const input = "mt-1 h-11 w-full border border-stone bg-surface px-3 text-sm";
  return (
    <form onSubmit={submit} className="mt-5 grid gap-6 lg:grid-cols-[2fr_1fr]">
      <div className="space-y-4">
        <label className="block text-sm font-medium">নাম<input required value={f.name} onChange={(e) => set("name", e.target.value)} className={input} /></label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium">ক্যাটাগরি
            <select value={f.categoryId} onChange={(e) => set("categoryId", e.target.value)} className={input}><option value="">বেছে নিন</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
          <label className="block text-sm font-medium">ব্র্যান্ড
            <select value={f.brandId} onChange={(e) => set("brandId", e.target.value)} className={input}><option value="">বেছে নিন</option>{brands.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        </div>
        <label className="block text-sm font-medium">বিবরণ
          <textarea rows={4} value={f.description} onChange={(e) => set("description", e.target.value)} className={`${input} h-auto py-2`} /></label>

        <div>
          <p className="text-sm font-medium">স্পেসিফিকেশন</p>
          {f.specs.map((s, i) => (
            <div key={i} className="mt-2 flex gap-2">
              <input aria-label="নাম" placeholder="যেমন: উপাদান" value={s.k} onChange={(e) => set("specs", f.specs.map((x, j) => j === i ? { ...x, k: e.target.value } : x))} className="h-11 w-2/5 border border-stone bg-surface px-3 text-sm" />
              <input aria-label="মান" placeholder="যেমন: সিরামিক" value={s.v} onChange={(e) => set("specs", f.specs.map((x, j) => j === i ? { ...x, v: e.target.value } : x))} className="h-11 flex-1 border border-stone bg-surface px-3 text-sm" />
              <button type="button" aria-label="সরান" onClick={() => set("specs", f.specs.filter((_, j) => j !== i))} className="h-11 w-11 text-danger">✕</button>
            </div>
          ))}
          <button type="button" onClick={() => set("specs", [...f.specs, { k: "", v: "" }])} className="mt-2 h-11 text-sm text-accent">+ আরেকটি যোগ করুন</button>
        </div>

        <div>
          <p className="text-sm font-medium">ছবি <span className="font-normal text-muted">(প্রথমটি মূল ছবি; প্রস্তাবিত ১২০০ px বর্গাকার)</span></p>
          <ul className="mt-2 grid grid-cols-3 gap-3 sm:grid-cols-4">
            {f.images.map((im, i) => (
              <li key={im.url} className="border border-stone bg-surface">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={im.url} alt="" className="aspect-square w-full object-cover" />
                <div className="flex justify-between text-sm">
                  <button type="button" aria-label="আগে নিন" onClick={() => move(i, -1)} className="h-11 flex-1">←</button>
                  <button type="button" aria-label="পরে নিন" onClick={() => move(i, 1)} className="h-11 flex-1">→</button>
                  <button type="button" aria-label="মুছুন" onClick={() => set("images", f.images.filter((_, j) => j !== i))} className="h-11 flex-1 text-danger">✕</button>
                </div>
              </li>
            ))}
          </ul>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple onChange={(e) => upload(e.target.files)} className="mt-3 block text-sm" />
          {uploading && <p className="mt-2 text-sm text-muted">আপলোড হচ্ছে…</p>}
        </div>
      </div>

      <aside className="h-fit space-y-3 border border-stone bg-surface p-4">
        <label className="block text-sm font-medium">দাম (৳)<input type="number" min={0} required value={f.price} onChange={(e) => set("price", Number(e.target.value))} className={input} /></label>
        <label className="block text-sm font-medium">অফার দাম (৳, ঐচ্ছিক)<input type="number" min={0} value={f.salePrice ?? ""} onChange={(e) => set("salePrice", e.target.value === "" ? null : Number(e.target.value))} className={input} /></label>
        <label className="block text-sm font-medium">ক্রয়মূল্য (৳)<input type="number" min={0} value={f.costPrice} onChange={(e) => set("costPrice", Number(e.target.value))} className={input} /></label>
        <label className="block text-sm font-medium">SKU<input value={f.sku} onChange={(e) => set("sku", e.target.value)} className={input} /></label>
        <label className="block text-sm font-medium">স্লাগ (ইংরেজি, লিংকের জন্য)<input value={f.slug} onChange={(e) => set("slug", e.target.value)} placeholder="যেমন: wall-hung-commode" className={input} /></label>
        {editing ? (
          <p className="text-sm text-muted">স্টক বদলাতে <a href="/admin/stock" className="text-accent underline">স্টক পেজ</a> ব্যবহার করুন।</p>
        ) : (
          <label className="block text-sm font-medium">প্রাথমিক স্টক<input type="number" min={0} value={f.stock} onChange={(e) => set("stock", Number(e.target.value))} className={input} /></label>
        )}
        <fieldset><legend className="text-sm font-medium">স্পেস</legend>
          {SPACES.map(([k, l]) => (
            <label key={k} className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={f.space.includes(k)} onChange={(e) => set("space", e.target.checked ? [...f.space, k] : f.space.filter((x) => x !== k))} />{l}</label>
          ))}
        </fieldset>
        <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={f.isActive} onChange={(e) => set("isActive", e.target.checked)} /> দোকানে দেখান (চালু)</label>
        <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={f.isFeatured} onChange={(e) => set("isFeatured", e.target.checked)} /> ফিচার্ড</label>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <button disabled={pending || uploading} className="h-12 w-full bg-accent font-medium text-ink transition hover:brightness-110 disabled:opacity-50">
          {pending ? "সংরক্ষণ হচ্ছে…" : editing ? "পরিবর্তন সংরক্ষণ করুন" : "প্রোডাক্ট যোগ করুন"}
        </button>
      </aside>
    </form>
  );
}
