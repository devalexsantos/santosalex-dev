"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, X, FilePlus2, RotateCcw, Trash2 } from "lucide-react";
import type { IdeaStatus } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  approveIdea,
  createDraftsForIdea,
  deleteIdea,
  discardIdea,
  reopenIdea,
} from "@/app/admin/(authed)/studio/_actions";
import { inputClass } from "./ui";

type Mode = null | "approve" | "discard";

/**
 * Approve / discard with a reason. The reasons are the "algorithm" input:
 * they go into the prompt of the daily suggestions (phase 2).
 */
export function IdeaActions({ id, status, compact = false }: { id: string; status: IdeaStatus; compact?: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [mode, setMode] = useState<Mode>(null);
  const [reason, setReason] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  function run(fn: () => Promise<{ error?: string }>, ok: string, after?: () => void) {
    start(async () => {
      const res = await fn();
      if (res.error) return void toast.error(res.error);
      toast.success(ok);
      setMode(null);
      setReason("");
      after?.();
      router.refresh();
    });
  }

  if (mode) {
    return (
      <div className="flex w-full items-center gap-2">
        <Input
          autoFocus
          className={inputClass}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder={mode === "approve" ? "Por que é boa? (opcional)" : "Por que descartar? (obrigatório)"}
          onKeyDown={(e) => e.key === "Escape" && setMode(null)}
        />
        <Button
          size="sm"
          disabled={pending}
          onClick={() =>
            mode === "approve"
              ? run(() => approveIdea(id, reason), "Ideia aprovada.")
              : run(() => discardIdea(id, reason), "Ideia descartada.")
          }
        >
          Confirmar
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setMode(null)}>
          Cancelar
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {status !== "approved" && status !== "discarded" && (
        <Button size="sm" variant="outline" disabled={pending} onClick={() => setMode("approve")}>
          <Check /> Muito boa
        </Button>
      )}
      {status !== "discarded" && (
        <Button size="sm" variant="ghost" disabled={pending} onClick={() => setMode("discard")}>
          <X /> Descartar
        </Button>
      )}
      {status !== "discarded" && !compact && (
        <Button
          size="sm"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const res = await createDraftsForIdea(id);
              if (res.error) return void toast.error(res.error);
              toast.success(res.created ? `${res.created} rascunho(s) criado(s).` : "Os 4 rascunhos já existem.");
              router.refresh();
            })
          }
        >
          <FilePlus2 /> Criar rascunhos PT/EN
        </Button>
      )}
      {status === "discarded" && (
        <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => reopenIdea(id), "Ideia reaberta.")}>
          <RotateCcw /> Reabrir
        </Button>
      )}
      {!compact && (
        <Button
          size="sm"
          variant="destructive"
          disabled={pending}
          onClick={() => {
            if (!confirmDelete) return setConfirmDelete(true);
            run(() => deleteIdea(id), "Ideia excluída.", () => router.push("/admin/studio"));
          }}
          onBlur={() => setConfirmDelete(false)}
        >
          <Trash2 /> {confirmDelete ? "Confirmar: excluir ideia e rascunhos" : "Excluir"}
        </Button>
      )}
    </div>
  );
}
