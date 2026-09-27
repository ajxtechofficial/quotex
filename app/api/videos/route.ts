import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin, requireApprovedUser } from "@/lib/auth";
import { authErrorResponse } from "@/lib/api-auth";
import { normalizeYouTubeVideoId, optionalText, parseBoolean, parseSortOrder, requiredText } from "@/lib/content-validation";

export async function GET() {
  try {
    const user = await requireApprovedUser();
    const videos = await prisma.vipVideo.findMany({
      where: user.role === "ADMIN" ? undefined : { published: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    });
    return NextResponse.json(videos);
  } catch (error) {
    const response = authErrorResponse(error);
    if (response) return response;
    console.error("Fetch videos error:", error);
    return NextResponse.json({ error: "Unable to load videos" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAdmin();
    const body = await request.json();
    const title = requiredText(body?.title, "video title", 200);
    const input = body?.youtubeVideoId ?? body?.youtubeUrl ?? body?.videoUrl;
    const youtubeVideoId = normalizeYouTubeVideoId(input);
    if (!youtubeVideoId) return NextResponse.json({ error: "Invalid YouTube URL" }, { status: 400 });
    const description = optionalText(body?.description, 1000);
    const video = await prisma.vipVideo.create({
      data: {
        title,
        description,
        youtubeVideoId,
        videoUrl: `https://www.youtube.com/watch?v=${youtubeVideoId}`,
        thumbnailUrl: null,
        sortOrder: parseSortOrder(body?.sortOrder),
        published: body?.published === undefined ? false : parseBoolean(body.published, "published"),
      },
    });
    return NextResponse.json(video, { status: 201 });
  } catch (error) {
    const response = authErrorResponse(error);
    if (response) return response;
    if (error instanceof Error && error.message.startsWith("Invalid")) return NextResponse.json({ error: error.message }, { status: 400 });
    console.error("Create video error:", error);
    return NextResponse.json({ error: "Unable to save video" }, { status: 500 });
  }
}
