import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/auth";
import { UserRole } from "@prisma/client";
import AccessRequestAdminPanel from "./AccessRequestAdminPanel";

export const dynamic = "force-dynamic";

export default async function AdminAccessRequestsPage() {
  const user = await getAuthenticatedUser();

  if (!user) {
    redirect("/login");
  }

  if (user.role !== UserRole.ADMIN) {
    redirect("/onboarding");
  }

  return (
    <main>
      <h1>Access requests</h1>
      <AccessRequestAdminPanel />
    </main>
  );
}
