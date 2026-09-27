import { redirect } from "next/navigation";
import Link from "next/link";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  try {
    await requireAdmin();
  } catch (error) {
    if (error instanceof Error && error.message === "AUTHENTICATION_REQUIRED") redirect("/login");
    redirect("/onboarding");
  }
  const [members, strategies, videos, requests] = await Promise.all([
    prisma.user.groupBy({ by: ["status"], where: { role: "MEMBER" }, _count: { _all: true } }),
    prisma.strategy.groupBy({ by: ["published"], _count: { _all: true } }),
    prisma.vipVideo.groupBy({ by: ["published"], _count: { _all: true } }),
    prisma.accessRequest.count({ where: { status: "PENDING" } }),
  ]);
  const count = (items: { published?: boolean; status?: string; _count: { _all: number } }[], key: boolean | string) =>
    items.find((item) => item.published === key || item.status === key)?._count._all ?? 0;
  return (
    <main className="content-container">
      <h1>Admin Dashboard</h1>
      <nav aria-label="Admin sections">
        <Link href="/admin/members">Members</Link>{" | "}
        <Link href="/admin/access-requests">Access Requests</Link>{" | "}
        <Link href="/admin/strategies">Strategies</Link>{" | "}
        <Link href="/admin/vip-videos">VIP Videos</Link>
      </nav>
      <section>
        <h2>Members</h2>
        <p>Total: {members.reduce((sum, item) => sum + item._count._all, 0)}</p>
        <p>Approved: {count(members, "APPROVED")} · Pending: {count(members, "PENDING")} · Rejected: {count(members, "REJECTED")} · Suspended: {count(members, "SUSPENDED")}</p>
      </section>
      <section>
        <h2>Content</h2>
        <p>Strategies: {count(strategies, true)} published · {count(strategies, false)} drafts</p>
        <p>VIP videos: {count(videos, true)} published · {count(videos, false)} drafts</p>
        <p>Pending access requests: {requests}</p>
      </section>
    </main>
  );
}
