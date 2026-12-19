import { ImageResponse } from "next/og";
import { getTranslations } from "next-intl/server";
import { OG_SIZE, OgCard } from "@/lib/og";
import { CLAUDIN } from "@/lib/claudin";

export const alt = "ClaudIn — open-source Claude Code plugin";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "claudin" });

  return new ImageResponse(
    (
      <OgCard
        eyebrow={t("eyebrow")}
        title="ClaudIn"
        subtitle={t("tagline")}
        meta={t("meta", { version: CLAUDIN.version, license: CLAUDIN.license })}
      />
    ),
    { ...size },
  );
}
