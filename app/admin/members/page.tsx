import Link from "next/link";
import { redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";
const PAGE_SIZE = 25;

export default async function AdminMembersPage({ searchParams }: { searchParams: Promise<{ page?: string; search?: string; status?: string }> }) {
  try {
    await requireAdmin();
  } catch (error) {
    if (error instanceof Error && error.message === "AUTHENTICATION_REQUIRED") redirect("/login");
    redirect("/onboarding");
  }
  const params = await searchParams;
  const page = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);
  const search = params.search?.trim() ?? "";
  const allowed = ["PENDING", "APPROVED", "REJECTED", "SUSPENDED"];
  const where = {
    role: "MEMBER" as const,
    ...(allowed.includes(params.status ?? "") ? { status: params.status as "PENDING" | "APPROVED" | "REJECTED" | "SUSPENDED" } : {}),
    ...(search ? { OR: [{ name: { contains: search, mode: "insensitive" as const } }, { email: { contains: search, mode: "insensitive" as const } }, { traderId: { contains: search, mode: "insensitive" as const } }] } : {}),
  };
  const [members, total] = await Promise.all([
    prisma.user.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE, select: { id: true, name: true, email: true, traderId: true, status: true, createdAt: true, _count: { select: { trades: true } } } }),
    prisma.user.count({ where }),
  ]);
  const query = (nextPage: number) => `/admin/members?page=${nextPage}&search=${encodeURIComponent(search)}&status=${encodeURIComponent(params.status ?? "")}`;
  return (
    <main className="content-container">
      <h1>Members</h1>
      <form method="get">
        <input name="search" defaultValue={search} placeholder="Search name, email, or Trader ID" />
        <select name="status" defaultValue={params.status ?? ""}><option value="">All statuses</option>{allowed.map((status) => <option key={status}>{status}</option>)}</select>
        <button type="submit">Filter</button>
      </form>
      {members.length === 0 ? <p>No members found.</p> : <table><thead><tr><th>Member</th><th>Email</th><th>Trader ID</th><th>Status</th><th>Joined</th><th>Trades</th></tr></thead><tbody>{members.map((member) => <tr key={member.id}><td><Link href={`/admin/members/${member.id}`}>{member.name || "Unnamed"}</Link></td><td>{member.email}</td><td>{member.traderId || "—"}</td><td>{member.status}</td><td>{member.createdAt.toLocaleDateString()}</td><td>{member._count.trades}</td></tr>)}</tbody></table>}
      <p>Page {page} of {Math.max(1, Math.ceil(total / PAGE_SIZE))} · {total} members</p>
      {page > 1 && <Link href={query(page - 1)}>Previous</Link>}{" "}{page < Math.ceil(total / PAGE_SIZE) && <Link href={query(page + 1)}>Next</Link>}
    </main>
  );
}
