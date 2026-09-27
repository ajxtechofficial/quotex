import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin, requireApprovedUser } from "@/lib/auth";
import { authErrorResponse } from "@/lib/api-auth";
import { normalizeYouTubeVideoId, optionalText, parseBoolean, parseSortOrder, requiredText } from "@/lib/content-validation";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, context: Context) {
  try {
    const user = await requireApprovedUser();
    const { id } = await context.params;
    const video = await prisma.vipVideo.findFirst({ where: { id, ...(user.role === "ADMIN" ? {} : { published: true }) } });
    if (!video) return NextResponse.json({ error: "Video not found" }, { status: 404 });
    return NextResponse.json(video);
  } catch (error) {
    const response = authErrorResponse(error);
    if (response) return response;
    console.error("Fetch video error:", error);
    return NextResponse.json({ error: "Unable to load video" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest, context: Context) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const body = await request.json();
    const data: Record<string, unknown> = {};
    if (body.title !== undefined) data.title = requiredText(body.title, "video title", 200);
    if (body.description !== undefined) data.description = optionalText(body.description, 1000);
    if (body.sortOrder !== undefined) data.sortOrder = parseSortOrder(body.sortOrder);
    if (body.published !== undefined) data.published = parseBoolean(body.published, "published");
    if (body.youtubeVideoId !== undefined || body.youtubeUrl !== undefined || body.videoUrl !== undefined) {
      const videoId = normalizeYouTubeVideoId(body.youtubeVideoId ?? body.youtubeUrl ?? body.videoUrl);
      if (!videoId) return NextResponse.json({ error: "Invalid YouTube URL" }, { status: 400 });
      data.youtubeVideoId = videoId;
      data.videoUrl = `https://www.youtube.com/watch?v=${videoId}`;
    }
    const video = await prisma.vipVideo.update({ where: { id }, data });
    return NextResponse.json(video);
  } catch (error) {
    const response = authErrorResponse(error);
    if (response) return response;
    if (error instanceof Error && error.message.startsWith("Invalid")) return NextResponse.json({ error: error.message }, { status: 400 });
    console.error("Update video error:", error);
    return NextResponse.json({ error: "Unable to save video" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, context: Context) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    await prisma.vipVideo.delete({ where: { id } });
    return NextResponse.json({ message: "Video deleted" });
  } catch (error) {
    const response = authErrorResponse(error);
    if (response) return response;
    console.error("Delete video error:", error);
    return NextResponse.json({ error: "Unable to delete video" }, { status: 500 });
  }
}
