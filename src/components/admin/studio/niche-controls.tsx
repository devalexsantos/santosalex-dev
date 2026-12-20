"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { SocialNetwork } from "@prisma/client";
import { Lightbulb, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { normalizeHandle } from "@/lib/studio/niche-handle";
import {
  addNicheProfile,
  deleteNicheProfile,
  ideaFromNicheTheme,
  toggleNicheProfile,
} from "@/app/admin/(authed)/studio/_actions";
import { inputClass, labelClass, selectClass } from "./ui";

export function NicheProfileForm() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [network, setNetwork] = useState<SocialNetwork>("linkedin");
  const [handle, setHandle] = useState("");
  const [name, setName] = useState("");
  const [note, setNote] = useState("");

  const preview = handle.trim() ? normalizeHandle(network, handle) : null;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      const res = await addNicheProfile({ network, handle, name, note });
      if (res.error) return void toast.error(res.error);
      toast.success("Perfil adicionado.");
      setHandle("");
      setName("");
      setNote("");
      router.refresh();
    });
  }

  return (
    <form onSubmit={submit} className="grid gap-3 md:grid-cols-[120px_1fr_1fr]">
      <div className="space-y-1.5">
        <Label className={labelClass}>Rede</Label>
        <select className={selectClass} value={network} onChange={(e) => setNetwork(e.target.value as SocialNetwork)}>
          <option value="linkedin">LinkedIn</option>
          <option value="x">X</option>
        </select>
      </div>
      <div className="space-y-1.5">
        <Label className={labelClass}>Perfil (link ou @usuário)</Label>
        <Input
          className={inputClass}
          value={handle}
          onChange={(e) => setHandle(e.target.value)}
          placeholder={network === "x" ? "@usuario ou https://x.com/usuario" : "https://www.linkedin.com/in/fulano"}
        />
        {handle.trim() && (
          <p className={cn("text-[11px]", preview ? "text-white/35" : "text-red-300")}>
            {preview ? `vai salvar como ${preview}` : "não reconheci esse perfil"}
          </p>
        )}
      </div>
      <div className="space-y-1.5">
        <Label className={labelClass}>Nome (opcional)</Label>
        <Input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="space-y-1.5 md:col-span-2 md:col-start-2">
        <Label className={labelClass}>Por que acompanhar (opcional)</Label>
        <Input
          className={inputClass}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="ex.: fala de front-end em escala, bom engajamento de devs BR"
        />
      </div>
      <div className="flex items-end">
        <Button type="submit" disabled={pending || !preview} className="w-full">
          <Plus /> Adicionar
        </Button>
      </div>
    </form>
  );
}

export function NicheProfileActions({ id, active }: { id: string; active: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [armed, setArmed] = useState(false);
  const run = (fn: () => Promise<{ error?: string }>) =>
    start(async () => {
      const res = await fn();
      if (res.error) toast.error(res.error);
      router.refresh();
    });

  return (
    <div className="flex items-center gap-3 text-xs">
      <button type="button" disabled={pending} onClick={() => run(() => toggleNicheProfile(id))} className="text-white/40 hover:text-white/80">
        {active ? "Pausar" : "Reativar"}
      </button>
      <button
        type="button"
        disabled={pending}
        onBlur={() => setArmed(false)}
        onClick={() => (armed ? run(() => deleteNicheProfile(id)) : setArmed(true))}
        className={armed ? "text-red-300" : "text-white/25 hover:text-white/60"}
      >
        {armed ? "Confirmar" : "Remover"}
      </button>
    </div>
  );
}

export function ThemeIdeaButton({ scanId, index, ideaId }: { scanId: string; index: number; ideaId?: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();

  if (ideaId) {
    return (
      <Link href={`/admin/studio/ideas/${ideaId}`} className="text-xs text-white/45 underline hover:text-white/80">
        Ver ideia
      </Link>
    );
  }
  return (
    <Button
      size="sm"
      variant="outline"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const res = await ideaFromNicheTheme(scanId, index);
          if (res.error) return void toast.error(res.error);
          toast.success("Virou ideia: está na fila para triar.");
          router.refresh();
        })
      }
    >
      <Lightbulb /> Virar ideia
    </Button>
  );
}
