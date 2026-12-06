import type { User as SupabaseUser } from "@supabase/supabase-js";
import prisma from "@/lib/prisma";

export async function provisionApplicationUser(supabaseUser: SupabaseUser) {
  const email = supabaseUser.email?.trim().toLowerCase();

  if (!email) {
    throw new Error("Supabase user has no email address.");
  }

  const existingBySupabaseId = await prisma.user.findUnique({
    where: { supabaseId: supabaseUser.id },
  });

  if (existingBySupabaseId) {
    return prisma.user.update({
      where: { id: existingBySupabaseId.id },
      data: {
        email,
        name:
          existingBySupabaseId.name ??
          (typeof supabaseUser.user_metadata?.full_name === "string"
            ? supabaseUser.user_metadata.full_name
            : typeof supabaseUser.user_metadata?.name === "string"
              ? supabaseUser.user_metadata.name
              : undefined),
      },
    });
  }

  const existingByEmail = await prisma.user.findUnique({
    where: { email },
  });

  if (existingByEmail?.supabaseId && existingByEmail.supabaseId !== supabaseUser.id) {
    throw new Error("An application user is already linked to another identity.");
  }

  if (existingByEmail) {
    if (!supabaseUser.email_confirmed_at) {
      throw new Error("A verified email is required to link an existing user.");
    }

    return prisma.user.update({
      where: {
        id: existingByEmail.id,
        OR: [{ supabaseId: null }, { supabaseId: supabaseUser.id }],
      },
      data: { supabaseId: supabaseUser.id },
    });
  }

  return prisma.user.create({
    data: {
      supabaseId: supabaseUser.id,
      email,
      name:
        typeof supabaseUser.user_metadata?.full_name === "string"
          ? supabaseUser.user_metadata.full_name
          : typeof supabaseUser.user_metadata?.name === "string"
            ? supabaseUser.user_metadata.name
            : null,
    },
  });
}
