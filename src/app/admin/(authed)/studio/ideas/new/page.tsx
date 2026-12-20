import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { requireAdminSession } from "@/lib/auth/admin-session";
import { IdeaForm } from "@/components/admin/studio/idea-form";

export const metadata: Metadata = { title: "Nova ideia · Studio" };

export default async function NewIdeaPage() {
  await requireAdminSession();
  return (
    <div className="max-w-3xl px-8 py-10">
      <Link href="/admin/studio" className="mb-6 inline-flex items-center gap-1 text-sm text-white/40 hover:text-white/70">
        <ChevronLeft className="h-4 w-4" /> Studio
      </Link>
      <h1 className="mb-6 text-2xl font-bold tracking-tight text-white">Nova ideia</h1>
      <IdeaForm />
    </div>
  );
}
