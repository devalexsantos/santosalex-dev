"use client";

import { useOptimistic, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { toggleBriefAction } from "@/app/admin/(authed)/studio/_actions";

type Action = { title: string; why: string; done: boolean };

/** The day's prioritized actions, checkable. */
export function BriefActions({ dateKey, actions }: { dateKey: string; actions: Action[] }) {
  const router = useRouter();
  const [, start] = useTransition();
  const [items, toggle] = useOptimistic(actions, (state, index: number) =>
    state.map((a, i) => (i === index ? { ...a, done: !a.done } : a)),
  );

  return (
    <ol className="space-y-2">
      {items.map((a, i) => (
        <li key={i}>
          <button
            type="button"
            aria-pressed={a.done}
            onClick={() =>
              start(async () => {
                toggle(i);
                const res = await toggleBriefAction(dateKey, i);
                if (res.error) toast.error(res.error);
                router.refresh();
              })
            }
            className="group flex w-full items-start gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-white/[0.03]"
          >
            <span
              className={cn(
                "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[11px]",
                a.done ? "border-[#d6c7a8] bg-[#d6c7a8] text-black" : "border-white/20 text-white/40",
              )}
            >
              {a.done ? <Check className="h-3 w-3" /> : i + 1}
            </span>
            <span>
              <span className={cn("block font-medium", a.done ? "text-white/35 line-through" : "text-white/90")}>{a.title}</span>
              <span className="block text-sm text-white/45">{a.why}</span>
            </span>
          </button>
        </li>
      ))}
    </ol>
  );
}
