import { redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { SharedContentAdminPanel } from "@/components/SharedContentAdminPanel";

export const dynamic = "force-dynamic";

export default async function AdminVipVideosPage() {
  try {
    await requireAdmin();
  } catch (error) {
    if (error instanceof Error && error.message === "AUTHENTICATION_REQUIRED") redirect("/login");
    redirect("/onboarding");
  }
  const videos = await prisma.vipVideo.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }] });
  return <main className="content-container"><h1>Manage VIP Videos</h1><SharedContentAdminPanel kind="videos" initialItems={videos} /></main>;
}
