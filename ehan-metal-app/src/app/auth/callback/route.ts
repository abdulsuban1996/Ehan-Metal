import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const rawNext = searchParams.get("next") ?? "/";
  // only allow same-site relative redirects
  let next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/";

  if (code) {
    const supabase = await createClient();
    const { data } = await supabase.auth.exchangeCodeForSession(code);
    // Owner and staff land on the admin dashboard automatically.
    if (next === "/" && data.user) {
      const { data: p } = await supabase.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
      if (p?.role === "owner" || p?.role === "staff") next = "/admin";
    }
  }
  return NextResponse.redirect(`${origin}${next}`);
}
