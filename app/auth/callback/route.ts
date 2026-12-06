import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { provisionApplicationUser } from "@/lib/auth-provisioning";

function callbackRedirect(path: string) {
  return new NextResponse(null, { status: 307, headers: { Location: path } });
}

export async function GET(request: Request) {
  const code = new URL(request.url).searchParams.get("code");

  if (!code) {
    return callbackRedirect("/login?error=oauth_callback_failed");
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    console.error("Authentication callback failed", error.code);
    return callbackRedirect("/login?error=oauth_callback_failed");
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return callbackRedirect("/login?error=oauth_user_missing");
  }

  try {
    const applicationUser = await provisionApplicationUser(user);
    return callbackRedirect(
      applicationUser.role === "ADMIN" ? "/admin" : applicationUser.status === "APPROVED" ? "/" : "/onboarding",
    );
  } catch {
    console.error("Authentication callback could not provision the application user");
    await supabase.auth.signOut();
    return callbackRedirect("/login?error=account_sync_failed");
  }
}
