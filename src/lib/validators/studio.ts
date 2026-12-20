import { z } from "zod";
import { normalizeHandle } from "@/lib/studio/niche-handle";

export const pillarSchema = z.enum([
  "ai_dev_workflow",
  "frontend_at_scale",
  "legacy_to_cloud",
  "build_in_public",
  "dev_career",
]);
export const networkSchema = z.enum(["linkedin", "x"]);
export const localeSchema = z.enum(["pt-BR", "en"]);

// ---------------------------------------------------------------------------
// Admin forms
// ---------------------------------------------------------------------------

export const ideaFormSchema = z.object({
  title: z.string().trim().min(3, "Título muito curto").max(200),
  insight: z.string().trim().min(10, "Descreva o insight").max(4000),
  pillar: pillarSchema,
  sourceLabel: z.string().trim().max(200).optional().or(z.literal("")),
});
export type IdeaFormValues = z.infer<typeof ideaFormSchema>;

export const socialPostFormSchema = z.object({
  body: z.string().max(3000),
  /** X follow-up posts, edited item by item. */
  thread: z.array(z.string().max(1000)).max(15).default([]),
  firstComment: z.string().max(1250).optional().or(z.literal("")),
});
export type SocialPostFormValues = z.infer<typeof socialPostFormSchema>;

export const scheduleSchema = z.object({
  /** ISO string with offset, built on the client from the local datetime input. */
  scheduledAt: z.iso.datetime({ offset: true }),
});

const PUBLISHED_HOSTS = ["linkedin.com", "x.com", "twitter.com"];

/** Link of the live post — only LinkedIn / X URLs are accepted. */
export const publishedUrlSchema = z
  .union([
    z.literal(""),
    z.url().refine((u) => {
      const host = new URL(u).hostname.toLowerCase();
      return PUBLISHED_HOSTS.some((d) => host === d || host.endsWith(`.${d}`));
    }, "Use o link do post no LinkedIn ou no X"),
  ])
  .optional()
  .transform((v) => v || null);

export const markPublishedSchema = z.object({ url: publishedUrlSchema });

export const discardSchema = z.object({
  reason: z.string().trim().min(3, "Diga o porquê: isso treina as próximas sugestões").max(500),
});

export const settingsSchema = z.object({
  /** One term per line. */
  blocklist: z.string().max(20000),
  defaultHour: z.coerce.number().int().min(0).max(23),
});

// ---------------------------------------------------------------------------
// Ingest API (capture skill → panel)
// ---------------------------------------------------------------------------

export const ingestDraftSchema = z.object({
  network: networkSchema,
  locale: localeSchema,
  body: z.string().trim().min(1).max(3000),
  thread: z.array(z.string().trim().min(1).max(1000)).max(15).default([]),
  firstComment: z.string().trim().max(1250).optional(),
});

export const ingestIdeaSchema = z.object({
  title: z.string().trim().min(3).max(200),
  insight: z.string().trim().min(10).max(4000),
  pillar: pillarSchema,
  sourceLabel: z.string().trim().max(200).optional(),
  drafts: z.array(ingestDraftSchema).max(8).default([]),
});

export const ingestPayloadSchema = z.object({
  ideas: z.array(ingestIdeaSchema).min(1).max(5),
});
export type IngestPayload = z.infer<typeof ingestPayloadSchema>;

// ---------------------------------------------------------------------------
// Metrics
// ---------------------------------------------------------------------------

/** Calendar date, YYYY-MM-DD (Brazil date). */
export const isoDateSchema = z.iso.date();

const count = z.number().int().min(0).max(100_000_000).nullable().optional();

export const METRIC_KEYS = [
  "xFollowers",
  "xFollowing",
  "linkedinFollowers",
  "linkedinConnections",
  "linkedinProfileViews",
  "linkedinImpressions",
  "githubFollowers",
  "claudinStars",
] as const;
export type MetricKey = (typeof METRIC_KEYS)[number];

export const metricSnapshotSchema = z.object({
  date: isoDateSchema.optional(),
  xFollowers: count,
  xFollowing: count,
  linkedinFollowers: count,
  linkedinConnections: count,
  linkedinProfileViews: count,
  linkedinImpressions: count,
  githubFollowers: count,
  claudinStars: count,
  note: z.string().trim().max(500).optional(),
});
export type MetricSnapshotInput = z.infer<typeof metricSnapshotSchema>;

export const POST_METRIC_KEYS = ["impressions", "reactions", "comments", "reposts"] as const;
export type PostMetricKey = (typeof POST_METRIC_KEYS)[number];

export const postMetricSchema = z.object({
  impressions: count,
  reactions: count,
  comments: count,
  reposts: count,
});
export type PostMetricInput = z.infer<typeof postMetricSchema>;

export const metricsPayloadSchema = z
  .object({
    snapshot: metricSnapshotSchema.optional(),
    posts: z.array(postMetricSchema.extend({ postId: z.string().min(1) })).max(100).default([]),
  })
  .refine((p) => p.snapshot || p.posts.length, "Envie snapshot e/ou posts");
export type MetricsPayload = z.infer<typeof metricsPayloadSchema>;

// ---------------------------------------------------------------------------
// Daily brief ("Hoje")
// ---------------------------------------------------------------------------

export const briefActionSchema = z.object({
  title: z.string().trim().min(3).max(160),
  why: z.string().trim().min(3).max(500),
});

export const briefPayloadSchema = z.object({
  date: isoDateSchema.optional(),
  summary: z.string().trim().max(800).optional(),
  actions: z.array(briefActionSchema).min(1).max(3),
  ideas: z.array(ingestIdeaSchema).max(5).default([]),
});
export type BriefPayload = z.infer<typeof briefPayloadSchema>;

// ---------------------------------------------------------------------------
// Niche
// ---------------------------------------------------------------------------

export const nicheProfileSchema = z
  .object({
    network: networkSchema,
    handle: z.string().trim().min(1, "Informe o perfil").max(300),
    name: z.string().trim().max(120).optional(),
    note: z.string().trim().max(300).optional(),
  })
  .transform((v, ctx) => {
    const handle = normalizeHandle(v.network, v.handle);
    if (!handle) {
      ctx.addIssue({
        code: "custom",
        path: ["handle"],
        message: v.network === "x" ? "Use @usuario ou o link do perfil no X" : "Use o link do perfil ou página no LinkedIn",
      });
      return z.NEVER;
    }
    return { ...v, handle, name: v.name || null, note: v.note || null };
  });
export type NicheProfileInput = z.input<typeof nicheProfileSchema>;

export const nicheThemeSchema = z.object({
  theme: z.string().trim().min(3).max(120),
  /** What the niche is discussing, in our own words (no copied text). */
  signal: z.string().trim().min(3).max(400),
  /** Alex's angle on it. */
  angle: z.string().trim().min(3).max(400),
  pillar: pillarSchema,
  handles: z.array(z.string().trim().min(1).max(120)).max(10).default([]),
});

export const nicheScanPayloadSchema = z.object({
  date: isoDateSchema.optional(),
  themes: z.array(nicheThemeSchema).min(1).max(8),
});
export type NicheScanPayload = z.infer<typeof nicheScanPayloadSchema>;
