"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { ContentPillar } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { PILLARS, PILLAR_KEYS } from "@/lib/studio/pillars";
import { createIdea, updateIdea } from "@/app/admin/(authed)/studio/_actions";
import { inputClass, labelClass, selectClass, textareaClass } from "./ui";

type Values = { title: string; insight: string; pillar: ContentPillar; sourceLabel: string };

export function IdeaForm({ ideaId, initial }: { ideaId?: string; initial?: Partial<Values> }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [values, setValues] = useState<Values>({
    title: initial?.title ?? "",
    insight: initial?.insight ?? "",
    pillar: initial?.pillar ?? "ai_dev_workflow",
    sourceLabel: initial?.sourceLabel ?? "",
  });

  const set = <K extends keyof Values>(k: K, v: Values[K]) => setValues((s) => ({ ...s, [k]: v }));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      if (ideaId) {
        const res = await updateIdea(ideaId, values);
        if (res.error) return void toast.error(res.error);
        toast.success("Ideia salva.");
        router.refresh();
      } else {
        const res = await createIdea(values);
        if (res.error || !res.id) return void toast.error(res.error ?? "Erro ao criar.");
        toast.success("Ideia criada.");
        router.push(`/admin/studio/ideas/${res.id}`);
      }
    });
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="space-y-1.5">
        <Label className={labelClass}>Título</Label>
        <Input className={inputClass} value={values.title} onChange={(e) => set("title", e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label className={labelClass}>Insight (o que você aprendeu, já generalizado)</Label>
        <Textarea
          className={textareaClass}
          value={values.insight}
          onChange={(e) => set("insight", e.target.value)}
          placeholder="Ex.: documentar componente no Storybook reduziu idas e voltas no review"
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label className={labelClass}>Pilar</Label>
          <select className={selectClass} value={values.pillar} onChange={(e) => set("pillar", e.target.value as ContentPillar)}>
            {PILLAR_KEYS.map((k) => (
              <option key={k} value={k}>
                {PILLARS[k].label}
              </option>
            ))}
          </select>
          <p className="text-[11px] text-white/30">{PILLARS[values.pillar].hint}</p>
        </div>
        <div className="space-y-1.5">
          <Label className={labelClass}>Origem (anonimizada, opcional)</Label>
          <Input
            className={inputClass}
            value={values.sourceLabel}
            onChange={(e) => set("sourceLabel", e.target.value)}
            placeholder="projeto front-end de produto financeiro"
          />
        </div>
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Salvando…" : ideaId ? "Salvar ideia" : "Criar ideia"}
      </Button>
    </form>
  );
}
