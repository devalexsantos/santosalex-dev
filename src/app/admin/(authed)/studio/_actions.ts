"use server";

import { revalidatePath } from "next/cache";
import type { SocialNetwork, SocialPostStatus } from "@prisma/client";
import { requireAdminSession } from "@/lib/auth/admin-session";
import { prisma } from "@/lib/prisma";
import { checkLeaksIn, formatFindings } from "@/lib/studio/leak-check";
import { canTransition, isEditable, lengthErrors } from "@/lib/studio/post-status";
import { getStudioSettings, parseBlocklist } from "@/lib/studio/settings";
import { markPublished } from "@/lib/studio/queue";
import { briefActions } from "@/lib/studio/brief";
import { saveSnapshot, savePostMetrics } from "@/lib/studio/metrics";
import { dateOnly } from "@/lib/studio/time";
import { ideaFromTheme } from "@/lib/studio/niche";
import {
  discardSchema,
  ideaFormSchema,
  isoDateSchema,
  metricSnapshotSchema,
  nicheProfileSchema,
  type NicheProfileInput,
  postMetricSchema,
  type MetricSnapshotInput,
  type PostMetricInput,
  markPublishedSchema,
  scheduleSchema,
  settingsSchema,
  socialPostFormSchema,
  type IdeaFormValues,
  type SocialPostFormValues,
} from "@/lib/validators/studio";

type ActionResult<T = object> = ({ error: string } & Partial<T>) | ({ error?: undefined } & T);

const STUDIO = "/admin/studio";

function refresh(...paths: string[]) {
  revalidatePath(STUDIO);
  revalidatePath(`${STUDIO}/calendar`);
  revalidatePath(`${STUDIO}/today`);
  revalidatePath(`${STUDIO}/metrics`);
  revalidatePath(`${STUDIO}/niche`);
  for (const p of paths) revalidatePath(p);
}

function zodError(issues: { message: string }[]): string {
  return issues.map((i) => i.message).join("; ");
}

async function leakError(texts: Array<string | null | undefined>): Promise<string | null> {
  const { blocklist } = await getStudioSettings();
  const findings = checkLeaksIn(texts, { blocklist });
  return findings.length ? `Checagem de vazamento: ${formatFindings(findings)}` : null;
}

// ---------------------------------------------------------------------------
// Ideas
// ---------------------------------------------------------------------------

export async function createIdea(raw: IdeaFormValues): Promise<ActionResult<{ id: string }>> {
  await requireAdminSession();
  const parsed = ideaFormSchema.safeParse(raw);
  if (!parsed.success) return { error: zodError(parsed.error.issues) };

  const leak = await leakError([parsed.data.title, parsed.data.insight, parsed.data.sourceLabel]);
  if (leak) return { error: leak };

  const idea = await prisma.contentIdea.create({
    data: { ...parsed.data, sourceLabel: parsed.data.sourceLabel || null, source: "manual" },
  });
  refresh();
  return { id: idea.id };
}

export async function updateIdea(id: string, raw: IdeaFormValues): Promise<ActionResult> {
  await requireAdminSession();
  const parsed = ideaFormSchema.safeParse(raw);
  if (!parsed.success) return { error: zodError(parsed.error.issues) };

  const leak = await leakError([parsed.data.title, parsed.data.insight, parsed.data.sourceLabel]);
  if (leak) return { error: leak };

  await prisma.contentIdea.update({
    where: { id },
    data: { ...parsed.data, sourceLabel: parsed.data.sourceLabel || null },
  });
  refresh(`${STUDIO}/ideas/${id}`);
  return {};
}

/** Approving keeps an optional "why it's good" — it trains future suggestions. */
export async function approveIdea(id: string, reason?: string): Promise<ActionResult> {
  await requireAdminSession();
  await prisma.contentIdea.update({
    where: { id },
    data: { status: "approved", feedbackReason: reason?.trim() || null },
  });
  refresh(`${STUDIO}/ideas/${id}`);
  return {};
}

export async function discardIdea(id: string, reason: string): Promise<ActionResult> {
  await requireAdminSession();
  const parsed = discardSchema.safeParse({ reason });
  if (!parsed.success) return { error: zodError(parsed.error.issues) };
  await prisma.contentIdea.update({
    where: { id },
    data: { status: "discarded", feedbackReason: parsed.data.reason },
  });
  refresh(`${STUDIO}/ideas/${id}`);
  return {};
}

export async function reopenIdea(id: string): Promise<ActionResult> {
  await requireAdminSession();
  await prisma.contentIdea.update({ where: { id }, data: { status: "idea" } });
  refresh(`${STUDIO}/ideas/${id}`);
  return {};
}

export async function deleteIdea(id: string): Promise<ActionResult> {
  await requireAdminSession();
  const published = await prisma.socialPost.count({ where: { ideaId: id, status: "published" } });
  if (published) return { error: "Essa ideia tem posts publicados: descarte em vez de excluir." };
  await prisma.$transaction([
    prisma.socialPost.deleteMany({ where: { ideaId: id } }),
    prisma.contentIdea.delete({ where: { id } }),
  ]);
  refresh();
  return {};
}

const COMBOS: Array<{ network: SocialNetwork; locale: "pt-BR" | "en" }> = [
  { network: "linkedin", locale: "pt-BR" },
  { network: "linkedin", locale: "en" },
  { network: "x", locale: "pt-BR" },
  { network: "x", locale: "en" },
];

/** Creates the missing LinkedIn/X × PT/EN drafts for an idea, seeded with the insight. */
export async function createDraftsForIdea(id: string): Promise<ActionResult<{ created: number }>> {
  await requireAdminSession();
  const idea = await prisma.contentIdea.findUnique({ where: { id }, include: { posts: true } });
  if (!idea) return { error: "Ideia não encontrada." };

  const missing = COMBOS.filter(
    (c) => !idea.posts.some((p) => p.network === c.network && p.locale === c.locale),
  );
  if (missing.length) {
    await prisma.socialPost.createMany({
      data: missing.map((c) => ({
        ideaId: id,
        network: c.network,
        locale: c.locale,
        body: c.network === "x" ? idea.title : `${idea.title}\n\n${idea.insight}`,
      })),
    });
  }
  if (idea.status === "idea") {
    await prisma.contentIdea.update({ where: { id }, data: { status: "approved" } });
  }
  refresh(`${STUDIO}/ideas/${id}`);
  return { created: missing.length };
}

// ---------------------------------------------------------------------------
// Social posts
// ---------------------------------------------------------------------------

async function loadPost(id: string) {
  const post = await prisma.socialPost.findUnique({ where: { id } });
  if (!post) throw new Error("Post não encontrado.");
  return post;
}

function postPaths(id: string, ideaId: string | null) {
  return [`${STUDIO}/posts/${id}`, ...(ideaId ? [`${STUDIO}/ideas/${ideaId}`] : [])];
}

/** Length + leak checks that gate approval, scheduling and publishing. */
async function readinessError(post: {
  network: SocialNetwork;
  body: string;
  thread: string[];
  firstComment: string | null;
}): Promise<string | null> {
  const lengths = lengthErrors(post.network, post.body, post.thread);
  if (lengths.length) return lengths.join(" ");
  return leakError([post.body, ...post.thread, post.firstComment]);
}

async function transition(
  id: string,
  to: SocialPostStatus,
  extra: { scheduledAt?: Date | null; publishedAt?: Date | null; publishedUrl?: string | null } = {},
): Promise<ActionResult> {
  const post = await loadPost(id);
  if (!canTransition(post.status, to)) {
    return { error: `Não dá para ir de "${post.status}" para "${to}".` };
  }
  if (to === "approved" || to === "scheduled") {
    const err = await readinessError(post);
    if (err) return { error: err };
  }
  // Conditional update: fails if someone (the cron) changed the status meanwhile.
  const { count } = await prisma.socialPost.updateMany({
    where: { id, status: post.status },
    data: { status: to, ...extra },
  });
  if (!count) return { error: "O post mudou enquanto você editava. Recarregue a página." };
  refresh(...postPaths(id, post.ideaId));
  return {};
}

export async function saveSocialPost(id: string, raw: SocialPostFormValues): Promise<ActionResult> {
  await requireAdminSession();
  const parsed = socialPostFormSchema.safeParse(raw);
  if (!parsed.success) return { error: zodError(parsed.error.issues) };

  const post = await loadPost(id);
  if (!isEditable(post.status)) return { error: "Esse post já foi publicado: desfaça a marcação para editar." };

  const thread = post.network === "x" ? parsed.data.thread.map((t) => t.trim()).filter(Boolean) : [];
  const data = {
    body: parsed.data.body,
    thread,
    firstComment: parsed.data.firstComment?.trim() || null,
  };

  // A scheduled post must stay publishable: re-run the checks on edit.
  if (post.status === "scheduled" || post.status === "approved") {
    const err = await readinessError({ network: post.network, ...data });
    if (err) return { error: `Não salvei: ${err} (volte para rascunho se precisar salvar incompleto).` };
  }

  await prisma.socialPost.update({ where: { id }, data });
  refresh(...postPaths(id, post.ideaId));
  return {};
}

export async function approvePost(id: string): Promise<ActionResult> {
  await requireAdminSession();
  return transition(id, "approved");
}

export async function backToDraft(id: string): Promise<ActionResult> {
  await requireAdminSession();
  return transition(id, "draft", { scheduledAt: null });
}

export async function schedulePost(id: string, scheduledAt: string): Promise<ActionResult> {
  await requireAdminSession();
  const parsed = scheduleSchema.safeParse({ scheduledAt });
  if (!parsed.success) return { error: "Data inválida." };
  const when = new Date(parsed.data.scheduledAt);
  if (when.getTime() < Date.now() - 60_000) return { error: "Escolha um horário no futuro." };
  return transition(id, "scheduled", { scheduledAt: when });
}

export async function unschedulePost(id: string): Promise<ActionResult> {
  await requireAdminSession();
  return transition(id, "approved", { scheduledAt: null });
}

/** Marks a post as live (after posting it by hand, or confirming what the skill did). */
export async function markPostPublished(id: string, url: string): Promise<ActionResult> {
  await requireAdminSession();
  const parsed = markPublishedSchema.safeParse({ url });
  if (!parsed.success) return { error: zodError(parsed.error.issues) };
  const post = await loadPost(id);
  const res = await markPublished(id, parsed.data.url);
  if (!res.ok) return { error: res.error };
  refresh(...postPaths(id, post.ideaId));
  return {};
}

/** Undo a wrong "published" mark: back to scheduled if it had a date, else approved. */
export async function unmarkPublished(id: string): Promise<ActionResult> {
  await requireAdminSession();
  const post = await loadPost(id);
  return transition(id, post.scheduledAt ? "scheduled" : "approved", { publishedAt: null, publishedUrl: null });
}

export async function deleteSocialPost(id: string): Promise<ActionResult> {
  await requireAdminSession();
  const post = await loadPost(id);
  if (post.status === "published") {
    return { error: "Post publicado fica no histórico. Desfaça a marcação antes, se precisar." };
  }
  await prisma.socialPost.delete({ where: { id } });
  refresh(...postPaths(id, post.ideaId));
  return {};
}

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

export async function saveSettings(raw: { blocklist: string; defaultHour: number }): Promise<ActionResult<{ terms: number }>> {
  await requireAdminSession();
  const parsed = settingsSchema.safeParse(raw);
  if (!parsed.success) return { error: zodError(parsed.error.issues) };
  const blocklist = parseBlocklist(parsed.data.blocklist);
  await prisma.studioSettings.upsert({
    where: { id: "singleton" },
    create: { id: "singleton", blocklist, defaultHour: parsed.data.defaultHour },
    update: { blocklist, defaultHour: parsed.data.defaultHour },
  });
  revalidatePath(`${STUDIO}/settings`);
  return { terms: blocklist.length };
}

// ---------------------------------------------------------------------------
// Hoje (daily brief)
// ---------------------------------------------------------------------------

/** Checks/unchecks one action of a day's brief. */
export async function toggleBriefAction(dateKey: string, index: number): Promise<ActionResult> {
  await requireAdminSession();
  if (!isoDateSchema.safeParse(dateKey).success) return { error: "Data inválida." };
  const brief = await prisma.dailyBrief.findUnique({ where: { date: dateOnly(dateKey) } });
  if (!brief) return { error: "Dica do dia não encontrada." };
  const actions = briefActions(brief);
  if (!actions[index]) return { error: "Ação não encontrada." };
  actions[index] = { ...actions[index], done: !actions[index].done };
  await prisma.dailyBrief.update({ where: { id: brief.id }, data: { actions } });
  refresh();
  return {};
}

// ---------------------------------------------------------------------------
// Metrics
// ---------------------------------------------------------------------------

export async function saveMetricSnapshot(raw: MetricSnapshotInput): Promise<ActionResult> {
  await requireAdminSession();
  const parsed = metricSnapshotSchema.safeParse(raw);
  if (!parsed.success) return { error: zodError(parsed.error.issues) };
  await saveSnapshot(parsed.data, "manual");
  refresh();
  return {};
}

export async function deleteMetricSnapshot(id: string): Promise<ActionResult> {
  await requireAdminSession();
  await prisma.metricSnapshot.delete({ where: { id } }).catch(() => null);
  refresh();
  return {};
}

export async function savePostMetricsAction(postId: string, raw: PostMetricInput): Promise<ActionResult> {
  await requireAdminSession();
  const parsed = postMetricSchema.safeParse(raw);
  if (!parsed.success) return { error: zodError(parsed.error.issues) };
  const res = await savePostMetrics([{ postId, ...parsed.data }]);
  if (!res.saved) return { error: "Só dá para registrar números de post publicado." };
  refresh(`${STUDIO}/posts/${postId}`);
  return {};
}

// ---------------------------------------------------------------------------
// Niche
// ---------------------------------------------------------------------------

export async function addNicheProfile(raw: NicheProfileInput): Promise<ActionResult> {
  await requireAdminSession();
  const parsed = nicheProfileSchema.safeParse(raw);
  if (!parsed.success) return { error: zodError(parsed.error.issues) };
  const exists = await prisma.nicheProfile.findUnique({
    where: { network_handle: { network: parsed.data.network, handle: parsed.data.handle } },
  });
  if (exists) return { error: "Esse perfil já está na lista." };
  await prisma.nicheProfile.create({ data: parsed.data });
  refresh();
  return {};
}

export async function toggleNicheProfile(id: string): Promise<ActionResult> {
  await requireAdminSession();
  const p = await prisma.nicheProfile.findUnique({ where: { id }, select: { active: true } });
  if (!p) return { error: "Perfil não encontrado." };
  await prisma.nicheProfile.update({ where: { id }, data: { active: !p.active } });
  refresh();
  return {};
}

export async function deleteNicheProfile(id: string): Promise<ActionResult> {
  await requireAdminSession();
  await prisma.nicheProfile.delete({ where: { id } }).catch(() => null);
  refresh();
  return {};
}

export async function ideaFromNicheTheme(scanId: string, index: number): Promise<ActionResult<{ ideaId: string }>> {
  await requireAdminSession();
  const res = await ideaFromTheme(scanId, index);
  if ("error" in res) return { error: res.error };
  refresh();
  return { ideaId: res.ideaId };
}
