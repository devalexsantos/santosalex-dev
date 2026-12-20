import { cn } from "@/lib/utils";

/** Shared admin field styles (same look as post-form.tsx). */
export const inputClass =
  "border-white/[0.08] bg-white/[0.03] text-white/90 placeholder:text-white/20 focus-visible:ring-primary/50";
export const textareaClass = cn(inputClass, "min-h-[120px] resize-y");
export const selectClass = cn(
  inputClass,
  "h-8 w-full rounded-lg border px-2.5 text-sm outline-none focus-visible:ring-3 [&>option]:bg-[#111118]",
);
export const panelClass = "rounded-xl border border-white/[0.06] bg-white/[0.02]";
export const labelClass = "text-xs font-medium text-white/60";
