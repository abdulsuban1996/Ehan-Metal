"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/client";

function LoginForm() {
  const params = useSearchParams();
  const rawNext = params.get("next") ?? "/";
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/";

  // Owner and staff land on the admin dashboard automatically.
  async function go() {
    if (next !== "/") return (window.location.href = next);
    const sb = createClient();
    const { data: { user } } = await sb.auth.getUser();
    const { data: p } = user ? await sb.from("profiles").select("role").eq("id", user.id).maybeSingle() : { data: null };
    window.location.href = p?.role === "owner" || p?.role === "staff" ? "/admin" : "/";
  }
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [signup, setSignup] = useState(false);
  const [info, setInfo] = useState("");

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setInfo("");
    const cleanEmail = email.trim();
    if (signup) {
      const { data, error } = await createClient().auth.signUp({
        email: cleanEmail, password,
        options: { emailRedirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
      });
      if (error) return setError(`অ্যাকাউন্ট তৈরি হয়নি: ${error.message}`);
      if (!data.session) return setInfo("আপনার ইমেইলে একটি লিংক পাঠানো হয়েছে। লিংকে ক্লিক করে অ্যাকাউন্ট চালু করুন।");
      await go();
      return;
    }
    const { error } = await createClient().auth.signInWithPassword({ email: cleanEmail, password });
    if (error) {
      const msg = error.message === "Invalid login credentials"
        ? "ইমেইল বা পাসওয়ার্ড সঠিক নয়। আবার চেষ্টা করুন।"
        : `লগইন করা যায়নি: ${error.message}`;
      return setError(msg);
    }
    await go();
  }

  async function google() {
    await createClient().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
    });
  }

  const field = "mt-1 h-12 w-full border border-stone bg-surface px-3";
  return (
    <main className="mx-auto max-w-sm px-4 py-16">
      <h1 className="text-2xl font-semibold">{signup ? "নতুন অ্যাকাউন্ট" : "সাইন ইন"}</h1>
      <form onSubmit={signIn} className="mt-6 space-y-4">
        <label className="block text-sm font-medium">
          ইমেইল
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
        </label>
        <label className="block text-sm font-medium">
          পাসওয়ার্ড
          <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className={field} />
        </label>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        {info && <p role="status" className="text-sm text-success">{info}</p>}
        <button className="h-12 w-full bg-accent font-medium text-ink">{signup ? "অ্যাকাউন্ট তৈরি করুন" : "সাইন ইন করুন"}</button>
      </form>
      <button onClick={google} className="mt-3 h-12 w-full border border-stone">গুগল দিয়ে সাইন ইন করুন</button>
      <button onClick={() => { setSignup(!signup); setError(""); setInfo(""); }} className="mt-4 h-11 w-full text-sm text-muted hover:text-ink">
        {signup ? "আগেই অ্যাকাউন্ট আছে? সাইন ইন করুন" : "নতুন অ্যাকাউন্ট তৈরি করুন"}
      </button>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
