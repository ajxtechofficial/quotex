import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireAuthenticatedUser } from "@/lib/auth";
import { normalizeTraderId } from "@/lib/access-requests";

export async function POST(request: Request) {
  try {
    const user = await requireAuthenticatedUser();
    if (user.status === "SUSPENDED") {
      return NextResponse.json(
        { error: "Access is suspended. Contact the administrator." },
        { status: 403 }
      );
    }
    const body = await request.json();
    const traderId = normalizeTraderId(body?.traderId);

    if (!traderId) {
      return NextResponse.json(
        { error: "A valid Quotex Trader ID is required." },
        { status: 400 }
      );
    }

    const pendingRequest = await prisma.accessRequest.findFirst({
      where: { userId: user.id, status: "PENDING" },
      select: { id: true },
    });

    if (pendingRequest) {
      return NextResponse.json(
        { error: "You already have an access request under review." },
        { status: 409 }
      );
    }

    const created = await prisma.$transaction(async (transaction) => {
      const accessRequest = await transaction.accessRequest.create({
        data: {
          userId: user.id,
          traderId,
          status: "PENDING",
        },
        select: {
          status: true,
          traderId: true,
          createdAt: true,
          rejectionReason: true,
        },
      });

      await transaction.user.update({
        where: { id: user.id },
        data: { status: "PENDING", traderId },
      });

      return accessRequest;
    });

    return NextResponse.json(
      {
        message: "Your request has been submitted. Please allow 24–48 hours for approval.",
        request: created,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof Error && error.message === "AUTHENTICATION_REQUIRED") {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json(
        { error: "You already have an access request under review." },
        { status: 409 }
      );
    }

    console.error("Access request creation failed:", error);
    return NextResponse.json({ error: "Unable to submit access request" }, { status: 500 });
  }
}
