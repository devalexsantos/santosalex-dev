"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { deleteMetricSnapshot, saveMetricSnapshot, savePostMetricsAction } from "@/app/admin/(authed)/studio/_actions";
import { METRIC_KEYS, POST_METRIC_KEYS, type MetricKey, type PostMetricKey } from "@/lib/validators/studio";
import { inputClass, labelClass } from "./ui";

/** "" → undefined (keep stored), otherwise a non-negative integer. */
function toCount(v: string): number | undefined {
  const t = v.trim().replace(/\./g, "");
  return t === "" ? undefined : Number(t);
}

type Labels = Record<MetricKey, { label: string; group: string; hint?: string }>;

export function SnapshotForm({
  today,
  labels,
  placeholders,
}: {
  today: string;
  labels: Labels;
  /** Latest known value per metric, shown as placeholder. */
  placeholders: Partial<Record<MetricKey, number | null>>;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [date, setDate] = useState(today);
  const [values, setValues] = useState<Record<MetricKey, string>>(
    () => Object.fromEntries(METRIC_KEYS.map((k) => [k, ""])) as Record<MetricKey, string>,
  );
  const [note, setNote] = useState("");

  const groups = [...new Set(METRIC_KEYS.map((k) => labels[k].group))];

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const input = {
      date,
      note: note.trim() || undefined,
      ...Object.fromEntries(METRIC_KEYS.map((k) => [k, toCount(values[k])])),
    };
    if (METRIC_KEYS.every((k) => input[k as keyof typeof input] === undefined) && !input.note) {
      return void toast.error("Preencha pelo menos um número.");
    }
    start(async () => {
      const res = await saveMetricSnapshot(input);
      if (res.error) return void toast.error(res.error);
      toast.success("Métricas salvas.");
      setValues(Object.fromEntries(METRIC_KEYS.map((k) => [k, ""])) as Record<MetricKey, string>);
      setNote("");
      router.refresh();
    });
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-1.5">
          <Label className={labelClass}>Data</Label>
          <Input type="date" className={inputClass} value={date} max={today} onChange={(e) => setDate(e.target.value)} />
        </div>
        <p className="pb-2 text-xs text-white/30">Campos vazios mantêm o que já está salvo nessa data.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {groups.map((g) => (
          <fieldset key={g} className="space-y-2">
            <legend className="mb-1 text-[11px] font-medium uppercase tracking-wider text-white/35">{g}</legend>
            {METRIC_KEYS.filter((k) => labels[k].group === g).map((k) => (
              <div key={k} className="space-y-1">
                <Label htmlFor={`m-${k}`} className={labelClass}>
                  {labels[k].label}
                  {labels[k].hint && <span className="ml-1 text-white/30">({labels[k].hint})</span>}
                </Label>
                <Input
                  id={`m-${k}`}
                  inputMode="numeric"
                  pattern="[0-9.]*"
                  className={inputClass}
                  value={values[k]}
                  placeholder={placeholders[k] != null ? String(placeholders[k]) : "—"}
                  onChange={(e) => setValues((v) => ({ ...v, [k]: e.target.value }))}
                />
              </div>
            ))}
          </fieldset>
        ))}
      </div>
      <div className="space-y-1.5">
        <Label className={labelClass}>Nota (opcional)</Label>
        <Input className={inputClass} value={note} onChange={(e) => setNote(e.target.value)} placeholder="ex.: post do ClaudIn viralizou" />
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Salvando…" : "Salvar métricas"}
      </Button>
    </form>
  );
}

export function DeleteSnapshotButton({ id }: { id: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [armed, setArmed] = useState(false);
  return (
    <button
      type="button"
      disabled={pending}
      onBlur={() => setArmed(false)}
      onClick={() =>
        armed
          ? start(async () => {
              await deleteMetricSnapshot(id);
              router.refresh();
            })
          : setArmed(true)
      }
      className={armed ? "text-xs text-red-300" : "text-xs text-white/25 hover:text-white/60"}
    >
      {armed ? "Confirmar" : "Excluir"}
    </button>
  );
}

export function PostMetricsForm({
  postId,
  labels,
  initial,
}: {
  postId: string;
  labels: Record<PostMetricKey, string>;
  initial: Partial<Record<PostMetricKey, number | null>> | null;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [values, setValues] = useState<Record<PostMetricKey, string>>(
    () => Object.fromEntries(POST_METRIC_KEYS.map((k) => [k, initial?.[k] != null ? String(initial[k]) : ""])) as Record<PostMetricKey, string>,
  );

  function submit(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      const input = Object.fromEntries(POST_METRIC_KEYS.map((k) => [k, toCount(values[k]) ?? null]));
      const res = await savePostMetricsAction(postId, input);
      if (res.error) return void toast.error(res.error);
      toast.success("Números do post salvos.");
      router.refresh();
    });
  }

  return (
    <form onSubmit={submit} className="space-y-2">
      <p className="text-[11px] font-medium uppercase tracking-wider text-white/30">Números do post</p>
      <div className="grid grid-cols-2 gap-2">
        {POST_METRIC_KEYS.map((k) => (
          <div key={k} className="space-y-1">
            <Label htmlFor={`pm-${k}`} className={labelClass}>
              {labels[k]}
            </Label>
            <Input
              id={`pm-${k}`}
              inputMode="numeric"
              pattern="[0-9.]*"
              className={inputClass}
              value={values[k]}
              onChange={(e) => setValues((v) => ({ ...v, [k]: e.target.value }))}
            />
          </div>
        ))}
      </div>
      <Button type="submit" size="sm" variant="outline" className="w-full" disabled={pending}>
        {pending ? "Salvando…" : "Salvar números"}
      </Button>
    </form>
  );
}
