import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin, requireApprovedUser } from "@/lib/auth";
import { authErrorResponse } from "@/lib/api-auth";
import { normalizeYouTubeVideoId, optionalText, parseBoolean, parseSortOrder, requiredText } from "@/lib/content-validation";

export async function GET() {
  try {
    const user = await requireAuthenticatedForRead();
    const strategies = await prisma.strategy.findMany({
      where: user.role === "ADMIN" ? undefined : { published: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    });
    return NextResponse.json(strategies);
  } catch (error) {
    const response = authErrorResponse(error);
    if (response) return response;
    console.error("Fetch strategies error:", error);
    return NextResponse.json({ error: "Unable to load strategies" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    const body = await request.json();
    const title = requiredText(body?.title, "strategy title", 200);
    const content = requiredText(body?.content, "strategy content", 50000);
    const description = optionalText(body?.description, 1000);
    const videoId = body?.youtubeVideoId ?? body?.youtubeUrl;
    const youtubeVideoId = videoId ? normalizeYouTubeVideoId(videoId) : null;
    if (videoId && !youtubeVideoId) {
      return NextResponse.json({ error: "Invalid YouTube URL" }, { status: 400 });
    }
    const slug = requiredText(body?.slug || title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""), "strategy slug", 200);
    const strategy = await prisma.strategy.create({
      data: { title, slug, content, description, youtubeVideoId, sortOrder: parseSortOrder(body?.sortOrder), published: body?.published === undefined ? false : parseBoolean(body.published, "published"), authorId: admin.id },
    });
    return NextResponse.json(strategy, { status: 201 });
  } catch (error) {
    const response = authErrorResponse(error);
    if (response) return response;
    if (error instanceof Error && error.message.startsWith("Invalid")) return NextResponse.json({ error: error.message }, { status: 400 });
    console.error("Create strategy error:", error);
    return NextResponse.json({ error: "Unable to save strategy" }, { status: 500 });
  }
}

async function requireAuthenticatedForRead() {
  const user = await requireApprovedUser();
  return user;
}
