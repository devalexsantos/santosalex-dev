"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CalendarClock, Check, CheckCheck, Copy, ExternalLink, Plus, Trash2, Undo2, X as XIcon } from "lucide-react";
import type { SocialNetwork, SocialPostStatus } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { checkLeaksIn, formatFindings } from "@/lib/studio/leak-check";
import { isEditable, LIMITS, xLength } from "@/lib/studio/post-status";
import { formatDateTime, fromLocalInput, toLocalInput } from "@/lib/studio/time";
import {
  approvePost,
  backToDraft,
  deleteSocialPost,
  markPostPublished,
  saveSocialPost,
  schedulePost,
  unschedulePost,
  unmarkPublished,
} from "@/app/admin/(authed)/studio/_actions";
import { inputClass, labelClass, panelClass, textareaClass } from "./ui";

export type EditorPost = {
  id: string;
  network: SocialNetwork;
  locale: string;
  status: SocialPostStatus;
  body: string;
  thread: string[];
  firstComment: string | null;
  scheduledAt: string | null;
  publishedAt: string | null;
  publishedUrl: string | null;
  ideaId: string | null;
};

function Counter({ value, max }: { value: number; max: number }) {
  return (
    <span className={cn("font-mono text-[11px]", value > max ? "text-red-400" : value > max * 0.9 ? "text-amber-300" : "text-white/30")}>
      {value}/{max}
    </span>
  );
}

export function PostEditor({
  post,
  blocklist,
  suggestedSlot,
}: {
  post: EditorPost;
  blocklist: string[];
  /** ISO of the next default posting slot. */
  suggestedSlot: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [body, setBody] = useState(post.body);
  const [thread, setThread] = useState<string[]>(post.thread);
  const [firstComment, setFirstComment] = useState(post.firstComment ?? "");
  const [when, setWhen] = useState(toLocalInput(post.scheduledAt ?? suggestedSlot));
  const [confirm, setConfirm] = useState<null | "delete">(null);
  const [liveUrl, setLiveUrl] = useState("");

  const editable = isEditable(post.status);
  const isX = post.network === "x";
  const dirty =
    body !== post.body || firstComment !== (post.firstComment ?? "") || JSON.stringify(thread) !== JSON.stringify(post.thread);

  const findings = useMemo(
    () => checkLeaksIn([body, ...thread, firstComment], { blocklist }),
    [body, thread, firstComment, blocklist],
  );
  const hook = body.split("\n")[0] ?? "";
  const linkInBody = isX && /https?:\/\//.test([body, ...thread].join(" "));

  function run(fn: () => Promise<{ error?: string }>, ok: string) {
    start(async () => {
      if (dirty && editable) {
        const saved = await saveSocialPost(post.id, { body, thread, firstComment });
        if (saved.error) return void toast.error(saved.error);
      }
      const res = await fn();
      setConfirm(null);
      if (res.error) return void toast.error(res.error);
      toast.success(ok);
      router.refresh();
    });
  }

  function save() {
    start(async () => {
      const res = await saveSocialPost(post.id, { body, thread, firstComment });
      if (res.error) return void toast.error(res.error);
      toast.success("Salvo.");
      router.refresh();
    });
  }

  /** Full text as it should be pasted: thread items and the link reply separated. */
  function fullText(): string {
    const parts = [body, ...thread];
    if (firstComment.trim()) parts.push(isX ? firstComment : `(1º comentário) ${firstComment}`);
    return parts.join(isX ? "\n\n---\n\n" : "\n\n");
  }

  async function copy() {
    await navigator.clipboard.writeText(isX ? fullText() : body);
    toast.success(isX && thread.length ? "Fio copiado (separado por ---)." : "Texto copiado.");
  }

  const composeUrl = isX
    ? `https://x.com/intent/post?text=${encodeURIComponent(body)}`
    : "https://www.linkedin.com/feed/?shareActive=true";

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      {/* Editor */}
      <div className="space-y-5">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label className={labelClass}>{isX ? "Post 1" : "Texto do post"}</Label>
            <Counter value={isX ? xLength(body) : [...body].length} max={isX ? LIMITS.x : LIMITS.linkedin} />
          </div>
          <Textarea
            className={cn(textareaClass, isX ? "min-h-[110px]" : "min-h-[320px]")}
            value={body}
            disabled={!editable}
            onChange={(e) => setBody(e.target.value)}
          />
        </div>

        {isX && (
          <div className="space-y-3">
            {thread.map((t, i) => (
              <div key={i} className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label className={labelClass}>Post {i + 2}</Label>
                  <div className="flex items-center gap-2">
                    <Counter value={xLength(t)} max={LIMITS.x} />
                    {editable && (
                      <button
                        type="button"
                        className="text-white/30 hover:text-red-400"
                        onClick={() => setThread((th) => th.filter((_, j) => j !== i))}
                        title="Remover"
                      >
                        <XIcon className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                <Textarea
                  className={cn(textareaClass, "min-h-[90px]")}
                  value={t}
                  disabled={!editable}
                  onChange={(e) => setThread((th) => th.map((x, j) => (j === i ? e.target.value : x)))}
                />
              </div>
            ))}
            {editable && (
              <Button type="button" size="sm" variant="ghost" onClick={() => setThread((th) => [...th, ""])}>
                <Plus /> Adicionar post ao fio
              </Button>
            )}
          </div>
        )}

        <div className="space-y-1.5">
          <Label className={labelClass}>
            {isX ? "Última resposta do fio (link vai aqui)" : "Primeiro comentário (link vai aqui)"}
          </Label>
          <Input
            className={inputClass}
            value={firstComment}
            disabled={!editable}
            onChange={(e) => setFirstComment(e.target.value)}
            placeholder="github.com/devalexsantos/claudin"
          />
        </div>

        {findings.length > 0 && (
          <div className="rounded-lg border border-red-500/20 bg-red-500/[0.06] px-4 py-3 text-xs text-red-300">
            <strong className="font-semibold">Checagem de vazamento:</strong> {formatFindings(findings)}. Não dá para
            aprovar nem agendar assim.
          </div>
        )}
        {linkInBody && (
          <div className="rounded-lg border border-amber-500/20 bg-amber-500/[0.06] px-4 py-3 text-xs text-amber-200">
            Link no corpo do X: cada post com URL custa mais na API. Prefira colocar o link na última resposta.
          </div>
        )}

        {editable && (
          <Button type="button" variant="outline" disabled={pending || !dirty} onClick={save}>
            {pending ? "Salvando…" : dirty ? "Salvar alterações" : "Salvo"}
          </Button>
        )}
      </div>

      {/* Side panel: status + actions */}
      <aside className="space-y-4">
        {!isX && (
          <div className={cn(panelClass, "p-4")}>
            <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-white/30">Gancho (antes do “ver mais”)</p>
            <p className="text-sm text-white/80">
              {hook.slice(0, LIMITS.linkedinHook)}
              {hook.length > LIMITS.linkedinHook && <span className="text-white/30">…</span>}
            </p>
          </div>
        )}

        <div className={cn(panelClass, "space-y-3 p-4")}>
          {post.status === "scheduled" && (
            <p className="text-sm text-amber-200">
              Agendado para <strong>{formatDateTime(post.scheduledAt)}</strong>
            </p>
          )}
          {post.status === "published" && (
            <div className="space-y-2 text-sm text-emerald-300">
              <p>Publicado {formatDateTime(post.publishedAt)}</p>
              {post.publishedUrl && (
                <a href={post.publishedUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs underline">
                  Ver na rede <ExternalLink className="h-3 w-3" />
                </a>
              )}
              <Button className="w-full" variant="ghost" disabled={pending} onClick={() => run(() => unmarkPublished(post.id), "Marcação desfeita.")}>
                <Undo2 /> Desfazer marcação
              </Button>
            </div>
          )}

          {post.status === "draft" && (
            <Button className="w-full" disabled={pending || findings.length > 0} onClick={() => run(() => approvePost(post.id), "Aprovado.")}>
              <Check /> Aprovar
            </Button>
          )}

          {(post.status === "approved" || post.status === "scheduled") && (
            <>
              <div className="space-y-1.5">
                <Label className={labelClass}>Horário (Brasília)</Label>
                <Input type="datetime-local" className={inputClass} value={when} onChange={(e) => setWhen(e.target.value)} />
              </div>
              <Button
                className="w-full"
                disabled={pending || findings.length > 0 || !when}
                onClick={() =>
                  run(async () => {
                    // scheduled → scheduled isn't a transition: unschedule first.
                    if (post.status === "scheduled") {
                      const r = await unschedulePost(post.id);
                      if (r.error) return r;
                    }
                    return schedulePost(post.id, fromLocalInput(when));
                  }, "Agendado.")
                }
              >
                <CalendarClock /> {post.status === "scheduled" ? "Reagendar" : "Agendar"}
              </Button>
              {post.status === "scheduled" && (
                <Button className="w-full" variant="ghost" disabled={pending} onClick={() => run(() => unschedulePost(post.id), "Agendamento removido.")}>
                  <Undo2 /> Tirar da agenda
                </Button>
              )}
              <div className="space-y-2 border-t border-white/[0.06] pt-3">
                <p className="text-[11px] text-white/40">
                  Postar à mão, ou peça ao Claude: <code>/publicar-posts</code>
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <Button size="sm" variant="outline" onClick={copy}>
                    <Copy /> Copiar
                  </Button>
                  <a
                    href={composeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-7 items-center justify-center gap-1 rounded-md border border-foreground/20 font-mono text-[0.8rem] text-white/80 hover:border-foreground/45"
                  >
                    <ExternalLink className="h-3.5 w-3.5" /> Abrir {isX ? "X" : "LinkedIn"}
                  </a>
                </div>
                <Input
                  className={inputClass}
                  value={liveUrl}
                  onChange={(e) => setLiveUrl(e.target.value)}
                  placeholder={isX ? "https://x.com/…/status/… (opcional)" : "https://www.linkedin.com/feed/update/… (opcional)"}
                />
                <Button
                  className="w-full"
                  variant="outline"
                  disabled={pending || findings.length > 0}
                  onClick={() => run(() => markPostPublished(post.id, liveUrl.trim()), "Marcado como publicado.")}
                >
                  <CheckCheck /> Marcar como publicado
                </Button>
              </div>
              <Button className="w-full" variant="ghost" disabled={pending} onClick={() => run(() => backToDraft(post.id), "Voltou para rascunho.")}>
                Voltar para rascunho
              </Button>
            </>
          )}

          {post.status !== "published" && (
            <Button
              className="w-full"
              variant="destructive"
              disabled={pending}
              onClick={() =>
                confirm === "delete"
                  ? run(
                      async () => {
                        const r = await deleteSocialPost(post.id);
                        if (!r.error) router.push(post.ideaId ? `/admin/studio/ideas/${post.ideaId}` : "/admin/studio");
                        return r;
                      },
                      "Rascunho excluído.",
                    )
                  : setConfirm("delete")
              }
              onBlur={() => setConfirm(null)}
            >
              <Trash2 /> {confirm === "delete" ? "Confirmar exclusão" : "Excluir"}
            </Button>
          )}
        </div>
      </aside>
    </div>
  );
}
