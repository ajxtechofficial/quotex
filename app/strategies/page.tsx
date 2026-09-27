import { requireApprovedUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function StrategiesPage() {
  let strategies;
  try {
    const user = await requireApprovedUser();
    strategies = await prisma.strategy.findMany({
      where: user.role === "ADMIN" ? undefined : { published: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    });
  } catch (error) {
    if (error instanceof Error && error.message === "AUTHENTICATION_REQUIRED") redirect("/login");
    redirect("/onboarding");
  }
  return (
    <main className="content-container">
      <h1>Strategies</h1>
      {strategies?.map((strategy) => (
        <article key={strategy.id}>
          <h2>{strategy.title}</h2>
          {strategy.description && <p>{strategy.description}</p>}
          <p>{strategy.content}</p>
          {strategy.youtubeVideoId && (
            <iframe
              title={strategy.title}
              src={`https://www.youtube.com/embed/${strategy.youtubeVideoId}`}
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
