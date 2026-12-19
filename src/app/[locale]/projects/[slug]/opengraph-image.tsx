import { ImageResponse } from "next/og";
import { getTranslations } from "next-intl/server";
import { prisma } from "@/lib/prisma";
import { OG_SIZE, OgCard } from "@/lib/og";

export const alt = "Project case study";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const t = await getTranslations({ locale, namespace: "projects" });

  const project = await prisma.project
    .findUnique({
      where: { slug },
      select: { title: true, shortDescription: true, categories: true, year: true },
    })
    .catch(() => null);

  const category = project?.categories[0];

  return new ImageResponse(
    (
      <OgCard
        eyebrow={category ? `${t("eyebrow")} / ${t(`filters.${category}`)}` : t("eyebrow")}
        title={project?.title ?? t("title")}
        subtitle={project?.shortDescription ?? undefined}
        meta={project?.year ? String(project.year) : undefined}
      />
    ),
    { ...size },
  );
}
