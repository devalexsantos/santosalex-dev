import { ImageResponse } from "next/og";
import { getTranslations } from "next-intl/server";
import { prisma } from "@/lib/prisma";
import { isoDate } from "@/lib/posts";
import { OG_SIZE, OgCard } from "@/lib/og";

export const alt = "Build note";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const t = await getTranslations({ locale, namespace: "buildNotes" });

  const post = await prisma.post
    .findFirst({
      where: { locale, slug },
      select: { title: true, excerpt: true, category: true, readingTime: true, publishedAt: true },
    })
    .catch(() => null);

  const meta = [
    isoDate(post?.publishedAt),
    post?.readingTime ? t("minutesShort", { minutes: post.readingTime }) : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return new ImageResponse(
    (
      <OgCard
        eyebrow={post?.category ? `${t("eyebrow")} / ${t(`filters.${post.category}`)}` : t("eyebrow")}
        title={post?.title ?? t("title")}
        subtitle={post?.excerpt ?? undefined}
        meta={meta || undefined}
      />
    ),
    { ...size },
  );
}
