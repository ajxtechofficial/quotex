import { redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { SharedContentAdminPanel } from "@/components/SharedContentAdminPanel";

export const dynamic = "force-dynamic";

export default async function AdminStrategiesPage() {
  try {
    await requireAdmin();
  } catch (error) {
    if (error instanceof Error && error.message === "AUTHENTICATION_REQUIRED") redirect("/login");
    redirect("/onboarding");
  }
  const strategies = await prisma.strategy.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }] });
  return <main className="content-container"><h1>Manage Strategies</h1><SharedContentAdminPanel kind="strategies" initialItems={strategies} /></main>;
}
