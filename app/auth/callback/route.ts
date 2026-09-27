import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { provisionApplicationUser } from "@/lib/auth-provisioning";

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");

  if (!code) {
    return NextResponse.redirect(new URL("/login?error=oauth_callback_failed", requestUrl.origin));
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    console.error("OAuth callback failed:", error);
    return NextResponse.redirect(new URL("/login?error=oauth_callback_failed", requestUrl.origin));
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.redirect(new URL("/login?error=oauth_user_missing", requestUrl.origin));
  }

  try {
    const applicationUser = await provisionApplicationUser(user);
    return NextResponse.redirect(
      new URL(applicationUser.role === "ADMIN" ? "/admin" : applicationUser.status === "APPROVED" ? "/" : "/onboarding", requestUrl.origin)
    );
  } catch (provisioningError) {
    console.error("OAuth user provisioning failed:", provisioningError);
    await supabase.auth.signOut();
    return NextResponse.redirect(new URL("/login?error=account_sync_failed", requestUrl.origin));
  }

}
