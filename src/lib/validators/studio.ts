import { z } from "zod";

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
