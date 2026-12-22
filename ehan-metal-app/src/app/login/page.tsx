"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/client";

function LoginForm() {
  const params = useSearchParams();
  const next = params.get("next") ?? "/";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const { error } = await createClient().auth.signInWithPassword({ email, password });
    if (error) return setError("ইমেইল বা পাসওয়ার্ড সঠিক নয়। আবার চেষ্টা করুন।");
    window.location.href = next;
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
      <h1 className="text-2xl font-semibold">সাইন ইন</h1>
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
        <button className="h-12 w-full bg-accent font-medium text-ink">সাইন ইন করুন</button>
      </form>
      <button onClick={google} className="mt-3 h-12 w-full border border-stone">গুগল দিয়ে সাইন ইন করুন</button>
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
