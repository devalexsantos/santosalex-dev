import { ImageResponse } from "next/og";
import { getTranslations } from "next-intl/server";
import { OG_SIZE, OgCard } from "@/lib/og";

export const alt = "Alex Santos — Senior Full Stack Developer";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const tCommon = await getTranslations({ locale, namespace: "common" });
  const tHome = await getTranslations({ locale, namespace: "home" });

  return new ImageResponse(
    (
      <OgCard
        eyebrow={`${tCommon("siteName")} / ${tHome("metaTitle")}`}
        title={tHome("title")}
        subtitle={tCommon("tagline")}
        meta={tHome("pill")}
      />
    ),
    { ...size },
  );
}
