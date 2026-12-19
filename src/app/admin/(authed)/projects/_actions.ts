"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdminSession } from "@/lib/auth/admin-session";
import { prisma } from "@/lib/prisma";
import { projectSchema, type ProjectFormValues } from "@/lib/validators/project";

// ---------------------------------------------------------------------------
// saveProject — create or update a project with all relations
// ---------------------------------------------------------------------------

export async function saveProject(
  projectId: string | null,
  rawData: ProjectFormValues
): Promise<{ error?: string }> {
  await requireAdminSession();

  const parsed = projectSchema.safeParse(rawData);
  if (!parsed.success) {
    return { error: parsed.error.issues.map((i) => i.message).join("; ") };
  }

  const data = parsed.data;

  // Normalize empty URL strings to null
  const coverImage = data.coverImage || null;
  const demoUrl = data.demoUrl || null;
  const githubUrl = data.githubUrl || null;

  // Drop gallery rows with no uploaded image; re-sequence order from position.
  const images = data.images
    .filter((img) => img.url)
    .map((img, idx) => ({
      url: img.url,
      caption: img.caption || null,
      order: idx + 1,
    }));

  // ── Determine the translation status to persist ──
  // Priority order:
  // 1. If markReviewed is true → reviewed (user explicitly confirmed)
  // 2. If PT content changed since last save AND previous status was
  //    translated or reviewed → needs_translation (source diverged)
  // 3. Otherwise, keep the incoming status from the form
  let translationStatus = data.translationStatus;

  if (data.markReviewed) {
    translationStatus = "reviewed";
  } else if (projectId) {
    // Detect PT diff: compare new PT fields against what's in the DB
    const existing = await prisma.project.findUnique({
      where: { id: projectId },
      select: {
        content: true,
        architecture: true,
        challenges: true,
        readme: true,
        translationStatus: true,
      },
    });

    if (existing) {
      const prevStatus = existing.translationStatus;

      if (prevStatus === "translated" || prevStatus === "reviewed") {
        // Compare PT-BR content snapshot
        type RawContent = { "pt-BR"?: Record<string, string> };
        const prevContent = existing.content as RawContent | null;
        const prevArch = existing.architecture as { "pt-BR"?: string } | null;
        const prevChallenges = existing.challenges as { "pt-BR"?: string } | null;
        const prevReadme = existing.readme as { "pt-BR"?: string } | null;

        const ptPrev = JSON.stringify({
          ...prevContent?.["pt-BR"],
          architecture: prevArch?.["pt-BR"] ?? "",
          challenges: prevChallenges?.["pt-BR"] ?? "",
          readme: prevReadme?.["pt-BR"] ?? "",
        });

        const ptNew = JSON.stringify({
          ...data.content["pt-BR"],
          architecture: data.architecture["pt-BR"],
          challenges: data.challenges["pt-BR"],
          readme: data.readme["pt-BR"],
        });

        if (ptPrev !== ptNew) {
          translationStatus = "needs_translation";
        }
      }
    }
  }

  try {
    if (projectId) {
      // --- UPDATE ---
      await prisma.$transaction(async (tx) => {
        await tx.project.update({
          where: { id: projectId },
          data: {
            slug: data.slug,
            title: data.title,
            shortDescription: data.shortDescription,
            categories: data.categories,
            status: data.status,
            translationStatus,
            year: data.year ?? null,
            featured: data.featured,
            order: data.order,
            coverImage,
            demoUrl,
            githubUrl,
            content: data.content,
            architecture: data.architecture,
            challenges: data.challenges,
            readme: data.readme,
          },
        });

        // Resolve tech ids
        const technologies = await tx.technology.findMany({
          where: { slug: { in: data.techSlugs } },
          select: { id: true },
        });

        // Delete + recreate relations (simpler than diffing)
        await tx.projectStack.deleteMany({ where: { projectId } });
        if (technologies.length > 0) {
          await tx.projectStack.createMany({
            data: technologies.map((t) => ({ projectId: projectId!, technologyId: t.id })),
          });
        }

        await tx.projectFeature.deleteMany({ where: { projectId } });
        if (data.features.length > 0) {
          await tx.projectFeature.createMany({
            data: data.features.map((f) => ({
              projectId: projectId!,
              title: f.title,
              description: f.description,
              order: f.order,
            })),
          });
        }

        await tx.projectDecision.deleteMany({ where: { projectId } });
        if (data.decisions.length > 0) {
          await tx.projectDecision.createMany({
            data: data.decisions.map((d) => ({
              projectId: projectId!,
              title: d.title,
              description: d.description,
              reason: d.reason,
              order: d.order,
            })),
          });
        }

        await tx.projectImage.deleteMany({ where: { projectId } });
        if (images.length > 0) {
          await tx.projectImage.createMany({
            data: images.map((img) => ({
              projectId: projectId!,
              url: img.url,
              caption: img.caption,
              order: img.order,
            })),
          });
        }
      });
    } else {
      // --- CREATE ---
      await prisma.$transaction(async (tx) => {
        const project = await tx.project.create({
          data: {
            slug: data.slug,
            title: data.title,
            shortDescription: data.shortDescription,
            categories: data.categories,
            status: data.status,
            translationStatus: "draft", // always draft on creation
            year: data.year ?? null,
            featured: data.featured,
            order: data.order,
            coverImage,
            demoUrl,
            githubUrl,
            content: data.content,
            architecture: data.architecture,
            challenges: data.challenges,
            readme: data.readme,
          },
        });

        const technologies = await tx.technology.findMany({
          where: { slug: { in: data.techSlugs } },
          select: { id: true },
        });

        if (technologies.length > 0) {
          await tx.projectStack.createMany({
            data: technologies.map((t) => ({ projectId: project.id, technologyId: t.id })),
          });
        }

        if (data.features.length > 0) {
          await tx.projectFeature.createMany({
            data: data.features.map((f) => ({
              projectId: project.id,
              title: f.title,
              description: f.description,
              order: f.order,
            })),
          });
        }

        if (data.decisions.length > 0) {
          await tx.projectDecision.createMany({
            data: data.decisions.map((d) => ({
              projectId: project.id,
              title: d.title,
              description: d.description,
              reason: d.reason,
              order: d.order,
            })),
          });
        }

        if (images.length > 0) {
          await tx.projectImage.createMany({
            data: images.map((img) => ({
              projectId: project.id,
              url: img.url,
              caption: img.caption,
              order: img.order,
            })),
          });
        }

        return project.id;
      });
    }
  } catch (err) {
    console.error("saveProject error:", err);
    if (err instanceof Error && err.message.includes("Unique constraint")) {
      return { error: "Esse slug já está em uso." };
    }
    return { error: "Erro ao salvar projeto. Tente novamente." };
  }

  // Revalidate public pages in both locales
  for (const locale of ["pt-BR", "en"]) {
    revalidatePath(`/${locale}/projects`, "layout");
    revalidatePath(`/${locale}/projects/${data.slug}`, "page");
  }

  redirect("/admin/projects");
}

// ---------------------------------------------------------------------------
// deleteProject
// ---------------------------------------------------------------------------

export async function deleteProject(projectId: string): Promise<{ error?: string }> {
  await requireAdminSession();

  try {
    // Cascade deletes handle features/decisions/stack via schema onDelete: Cascade
    const project = await prisma.project.delete({ where: { id: projectId } });

    for (const locale of ["pt-BR", "en"]) {
      revalidatePath(`/${locale}/projects`, "layout");
      revalidatePath(`/${locale}/projects/${project.slug}`, "page");
    }
  } catch (err) {
    console.error("deleteProject error:", err);
    return { error: "Erro ao excluir projeto." };
  }

  return {};
}
