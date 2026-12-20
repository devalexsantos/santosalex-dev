import type { Metadata } from "next";
import { ExternalLink } from "lucide-react";
import { requireAdminSession } from "@/lib/auth/admin-session";
import { prisma } from "@/lib/prisma";
import { cn } from "@/lib/utils";
import { nicheThemes } from "@/lib/studio/niche";
import { displayHandle, profileUrl } from "@/lib/studio/niche-handle";
import { formatDay } from "@/lib/studio/time";
import { StudioHeader } from "@/components/admin/studio/studio-header";
import { NetworkBadge, PillarBadge } from "@/components/admin/studio/badges";
import { NicheProfileActions, NicheProfileForm, ThemeIdeaButton } from "@/components/admin/studio/niche-controls";
import { panelClass } from "@/components/admin/studio/ui";

export const metadata: Metadata = { title: "Nicho · Studio" };

export default async function StudioNichePage() {
  await requireAdminSession();
  const [profiles, scan] = await Promise.all([
    prisma.nicheProfile.findMany({ orderBy: [{ active: "desc" }, { network: "asc" }, { handle: "asc" }] }),
    prisma.nicheScan.findFirst({ orderBy: { date: "desc" } }),
  ]);
  const themes = nicheThemes(scan);
  const active = profiles.filter((p) => p.active).length;

  return (
    <div className="max-w-5xl px-8 py-10">
      <StudioHeader
        active="/admin/studio/niche"
        title="Nicho"
        subtitle="Perfis que você acompanha. O Claude lê os posts recentes deles (só leitura) com /radar-do-nicho e traz os temas com o seu ângulo."
      />

      <section className="mb-10">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-white/40">Temas em alta</h2>
          {scan && (
            <span className="text-xs text-white/30">
              leitura de {formatDay(scan.date, { day: "2-digit", month: "long" })}
            </span>
          )}
        </div>
        {scan && themes.length ? (
          <div className="grid gap-3 md:grid-cols-2">
            {themes.map((t, i) => (
              <div key={i} className={cn(panelClass, "flex flex-col gap-3 p-4")}>
                <div className="flex items-center gap-2">
                  <PillarBadge pillar={t.pillar} />
                </div>
                <div>
                  <p className="font-medium text-white/90">{t.theme}</p>
                  <p className="mt-1 text-sm text-white/45">{t.signal}</p>
                </div>
                <p className="border-l-2 border-[#d6c7a8]/60 pl-3 text-sm text-white/75">{t.angle}</p>
                <div className="mt-auto flex items-center justify-between gap-3">
                  <span className="truncate text-[11px] text-white/30">{t.handles.join(" · ")}</span>
                  <ThemeIdeaButton scanId={scan.id} index={i} ideaId={t.ideaId} />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className={cn(panelClass, "p-5 text-sm text-white/40")}>
            {active
              ? "Nenhuma leitura ainda. Peça ao Claude: /radar-do-nicho"
              : "Adicione perfis abaixo e depois peça ao Claude: /radar-do-nicho"}
          </p>
        )}
      </section>

      <section className="mb-6">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-white/40">
          Perfis <span className="text-white/25">({active} ativos)</span>
        </h2>
        <div className={cn(panelClass, "mb-4 p-5")}>
          <NicheProfileForm />
        </div>
        {profiles.length > 0 && (
          <ul className={cn(panelClass, "divide-y divide-white/[0.04]")}>
            {profiles.map((p) => (
              <li key={p.id} className={cn("flex items-center gap-3 px-4 py-3", !p.active && "opacity-45")}>
                <NetworkBadge network={p.network} />
                <div className="min-w-0 flex-1">
                  <a
                    href={profileUrl(p.network, p.handle)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-sm text-white/80 hover:text-white"
                  >
                    {p.name ?? displayHandle(p.network, p.handle)}
                    {p.name && <span className="text-white/35">{displayHandle(p.network, p.handle)}</span>}
                    <ExternalLink className="h-3 w-3 text-white/30" />
                  </a>
                  {p.note && <p className="truncate text-xs text-white/40">{p.note}</p>}
                </div>
                {!p.active && <span className="text-[11px] text-white/35">pausado</span>}
                <NicheProfileActions id={p.id} active={p.active} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
