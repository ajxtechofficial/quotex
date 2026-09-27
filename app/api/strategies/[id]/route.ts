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
    const strategy = await prisma.strategy.findFirst({
      where: { id, ...(user.role === "ADMIN" ? {} : { published: true }) },
    });
    if (!strategy) return NextResponse.json({ error: "Strategy not found" }, { status: 404 });
    return NextResponse.json(strategy);
  } catch (error) {
    const response = authErrorResponse(error);
    if (response) return response;
    console.error("Fetch strategy error:", error);
    return NextResponse.json({ error: "Unable to load strategy" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest, context: Context) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const body = await request.json();
    const data: Record<string, unknown> = {};
    if (body.title !== undefined) data.title = requiredText(body.title, "strategy title", 200);
    if (body.content !== undefined) data.content = requiredText(body.content, "strategy content", 50000);
    if (body.description !== undefined) data.description = optionalText(body.description, 1000);
    if (body.slug !== undefined) data.slug = requiredText(body.slug, "strategy slug", 200);
    if (body.sortOrder !== undefined) data.sortOrder = parseSortOrder(body.sortOrder);
    if (body.published !== undefined) data.published = parseBoolean(body.published, "published");
    if (body.youtubeVideoId !== undefined || body.youtubeUrl !== undefined) {
      const input = body.youtubeVideoId ?? body.youtubeUrl;
      const videoId = input ? normalizeYouTubeVideoId(input) : null;
      if (input && !videoId) return NextResponse.json({ error: "Invalid YouTube URL" }, { status: 400 });
      data.youtubeVideoId = videoId;
    }
    const strategy = await prisma.strategy.update({ where: { id }, data });
    return NextResponse.json(strategy);
  } catch (error) {
    const response = authErrorResponse(error);
    if (response) return response;
    if (error instanceof Error && error.message.startsWith("Invalid")) return NextResponse.json({ error: error.message }, { status: 400 });
    console.error("Update strategy error:", error);
    return NextResponse.json({ error: "Unable to save strategy" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, context: Context) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    await prisma.strategy.delete({ where: { id } });
    return NextResponse.json({ message: "Strategy deleted" });
  } catch (error) {
    const response = authErrorResponse(error);
    if (response) return response;
    console.error("Delete strategy error:", error);
    return NextResponse.json({ error: "Unable to delete strategy" }, { status: 500 });
  }
}
