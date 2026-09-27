import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    const { id } = await context.params;
    const accessRequest = await prisma.accessRequest.findUnique({ where: { id } });

    if (!accessRequest) {
      return NextResponse.json({ error: "Access request not found" }, { status: 404 });
    }
    if (accessRequest.status !== "PENDING") {
      return NextResponse.json({ error: "Only pending requests can be approved" }, { status: 409 });
    }

    const reviewedAt = new Date();
    const updated = await prisma.$transaction(async (transaction) => {
      const result = await transaction.accessRequest.updateMany({
        where: { id, status: "PENDING" },
        data: { status: "APPROVED", reviewedAt, reviewedBy: admin.id },
      });

      if (result.count !== 1) {
        return false;
      }

      await transaction.user.update({
        where: { id: accessRequest.userId },
        data: { status: "APPROVED", traderId: accessRequest.traderId },
      });
      return true;
    });

    if (!updated) {
      return NextResponse.json({ error: "The request was already reviewed" }, { status: 409 });
    }

    return NextResponse.json({ message: "Access request approved" });
  } catch (error) {
    if (error instanceof Error && error.message === "AUTHENTICATION_REQUIRED") {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }
    if (error instanceof Error && error.message === "ADMIN_REQUIRED") {
      return NextResponse.json({ error: "Administrator access required" }, { status: 403 });
    }

    console.error("Access request approval failed:", error);
    return NextResponse.json({ error: "Unable to approve access request" }, { status: 500 });
  }
}
