import type { ContentPillar, IdeaStatus, SocialNetwork, SocialPostStatus } from "@prisma/client";
import { cn } from "@/lib/utils";
import { PILLARS } from "@/lib/studio/pillars";
import { STATUS_LABELS } from "@/lib/studio/post-status";

const pill = "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium whitespace-nowrap";

const POST_STATUS_STYLE: Record<SocialPostStatus, string> = {
  draft: "bg-white/5 text-white/40",
  approved: "bg-sky-500/10 text-sky-300",
  scheduled: "bg-amber-500/10 text-amber-300",
  published: "bg-emerald-500/10 text-emerald-400",
};

export function PostStatusBadge({ status }: { status: SocialPostStatus }) {
  return <span className={cn(pill, POST_STATUS_STYLE[status])}>{STATUS_LABELS[status]}</span>;
}

const IDEA_STATUS: Record<IdeaStatus, { label: string; style: string }> = {
  idea: { label: "Nova", style: "bg-white/5 text-white/50" },
  approved: { label: "Aprovada", style: "bg-emerald-500/10 text-emerald-400" },
  discarded: { label: "Descartada", style: "bg-red-500/10 text-red-400/80" },
};

export function IdeaStatusBadge({ status }: { status: IdeaStatus }) {
  const s = IDEA_STATUS[status];
  return <span className={cn(pill, s.style)}>{s.label}</span>;
}

export function NetworkBadge({ network, locale }: { network: SocialNetwork; locale?: string }) {
  return (
    <span className={cn(pill, "gap-1 border border-white/[0.08] bg-white/[0.03] font-mono text-white/70")}>
      {network === "linkedin" ? "LinkedIn" : "X"}
      {locale && <span className="text-white/35">{locale === "pt-BR" ? "PT" : "EN"}</span>}
    </span>
  );
}

export function PillarBadge({ pillar }: { pillar: ContentPillar }) {
  return <span className={cn(pill, "bg-[#d6c7a8]/10 text-[#d6c7a8]")}>{PILLARS[pillar].label}</span>;
}
