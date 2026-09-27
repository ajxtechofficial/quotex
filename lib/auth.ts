import prisma from "@/lib/prisma";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { UserRole, UserStatus } from "@prisma/client";

export async function getAuthenticatedUser() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user: supabaseUser },
    error,
  } = await supabase.auth.getUser();

  if (error || !supabaseUser) {
    return null;
  }

  return prisma.user.findUnique({
    where: { supabaseId: supabaseUser.id },
  });
}

export async function requireAuthenticatedUser() {
  const user = await getAuthenticatedUser();

  if (!user) {
    throw new Error("AUTHENTICATION_REQUIRED");
  }

  return user;
}

export async function requireAdmin() {
  const user = await requireAuthenticatedUser();

  if (user.role !== UserRole.ADMIN) {
    throw new Error("ADMIN_REQUIRED");
  }

  return user;
}

export async function requireApprovedUser() {
  const user = await requireAuthenticatedUser();

  if (user.role === UserRole.ADMIN) {
    return user;
  }

  const approvedRequest = await prisma.accessRequest.findFirst({
    where: {
      userId: user.id,
      status: "APPROVED",
    },
    orderBy: { reviewedAt: "desc" },
  });

  if (user.status !== UserStatus.APPROVED || !approvedRequest) {
    throw new Error("APPROVAL_REQUIRED");
  }

  return user;
}
