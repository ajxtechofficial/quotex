import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { provisionApplicationUser } from "@/lib/auth-provisioning";

export async function POST() {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const applicationUser = await provisionApplicationUser(user);

    return NextResponse.json({
      user: {
        id: applicationUser.id,
        email: applicationUser.email,
        name: applicationUser.name,
        role: applicationUser.role,
        status: applicationUser.status,
      },
    });
  } catch (error) {
    console.error("Authentication sync failed:", error);
    return NextResponse.json({ error: "Unable to synchronize user account" }, { status: 500 });
  }
}
