"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { saveSettings } from "@/app/admin/(authed)/studio/_actions";
import { inputClass, labelClass, textareaClass } from "./ui";

export function SettingsForm({ blocklist, defaultHour }: { blocklist: string[]; defaultHour: number }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [text, setText] = useState(blocklist.join("\n"));
  const [hour, setHour] = useState(defaultHour);

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const res = await saveSettings({ blocklist: text, defaultHour: hour });
          if (res.error) return void toast.error(res.error);
          toast.success(`Salvo: ${res.terms} termo(s) na lista.`);
          router.refresh();
        });
      }}
    >
      <div className="space-y-1.5">
        <Label className={labelClass}>Termos proibidos (um por linha; linhas com # são comentários)</Label>
        <Textarea
          className={`${textareaClass} min-h-[200px] font-mono text-sm`}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={"# clientes, sistemas internos, pessoas, hosts\nnome-do-cliente\nnome-do-sistema-interno"}
        />
        <p className="text-[11px] text-white/30">
          A skill <code>capturar-insights</code> baixa essa lista antes de enviar ideias, e o servidor checa de novo.
        </p>
      </div>
      <div className="w-40 space-y-1.5">
        <Label className={labelClass}>Horário padrão (Brasília)</Label>
        <Input
          type="number"
          min={0}
          max={23}
          className={inputClass}
          value={hour}
          onChange={(e) => setHour(Number(e.target.value))}
        />
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Salvando…" : "Salvar configurações"}
      </Button>
    </form>
  );
}
