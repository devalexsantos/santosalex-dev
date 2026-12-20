import type { ContentPillar } from "@prisma/client";

/** Mirror of the 5 pillars in rotina/rotina-diaria.md. */
export const PILLARS: Record<ContentPillar, { label: string; hint: string }> = {
  ai_dev_workflow: {
    label: "IA no dia a dia de dev",
    hint: "Claude Code, ClaudIn, economizar tokens, antes/depois com IA",
  },
  frontend_at_scale: {
    label: "Front-end de produto grande",
    hint: "design system, TanStack, monorepo, autenticação no front",
  },
  legacy_to_cloud: {
    label: "Migrar legado para a nuvem",
    hint: "Express → NestJS, Docker/K8s, ArgoCD, CI/CD",
  },
  build_in_public: {
    label: "Build in public",
    hint: "side projects, homelab, decisões de stack",
  },
  dev_career: {
    label: "Carreira de dev no Brasil",
    hint: "trajetória, júnior → sênior, estudar com IA, consultoria",
  },
};

export const PILLAR_KEYS = Object.keys(PILLARS) as ContentPillar[];
