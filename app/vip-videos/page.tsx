import { requireApprovedUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function VipVideosPage() {
  let videos;
  try {
    const user = await requireApprovedUser();
    videos = await prisma.vipVideo.findMany({
      where: user.role === "ADMIN" ? undefined : { published: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    });
  } catch (error) {
    if (error instanceof Error && error.message === "AUTHENTICATION_REQUIRED") redirect("/login");
    redirect("/onboarding");
  }
  return (
    <main className="content-container">
      <h1>VIP Videos</h1>
      {videos?.map((video) => (
        <article key={video.id}>
          <h2>{video.title}</h2>
          {video.description && <p>{video.description}</p>}
          {video.youtubeVideoId && (
            <iframe
              title={video.title}
              src={`https://www.youtube.com/embed/${video.youtubeVideoId}`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
          )}
        </article>
      ))}
    </main>
  );
}
