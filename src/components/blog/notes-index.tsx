"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { useTranslations } from "next-intl";
import { NoteList, type NoteRowData } from "@/components/blog/note-row";
import { cn } from "@/lib/utils";

interface NotesIndexProps {
  notes: Array<NoteRowData & { category: string }>;
  categories: Array<{ value: string; label: string }>;
  initialCategory?: string;
}

function normalize(s: string) {
  return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

/** Client-side filter (category chips + text search) over the already-loaded notes. */
export function NotesIndex({ notes, categories, initialCategory = "all" }: NotesIndexProps) {
  const t = useTranslations("buildNotes");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState(initialCategory);

  // Only offer categories that actually have notes.
  const usedCategories = useMemo(
    () => categories.filter((c) => notes.some((n) => n.category === c.value)),
    [categories, notes],
  );

  const filtered = useMemo(() => {
    const q = normalize(query.trim());
    return notes.filter((n) => {
      if (category !== "all" && n.category !== category) return false;
      if (!q) return true;
      return normalize(`${n.title} ${n.excerpt}`).includes(q);
    });
  }, [notes, query, category]);

  const chip = (active: boolean) =>
    cn(
      "shrink-0 rounded-sm border px-2.5 py-1 font-mono text-[0.6875rem] uppercase tracking-wider transition-colors",
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
      active
        ? "border-primary/60 text-primary"
        : "border-border text-muted-foreground hover:border-foreground/30 hover:text-foreground",
    );

  return (
    <div>
      <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="group"
          aria-label="Filter by category"
          className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0"
        >
          <button type="button" className={chip(category === "all")} aria-pressed={category === "all"} onClick={() => setCategory("all")}>
            {t("filters.all")}
          </button>
          {usedCategories.map((c) => (
            <button
              key={c.value}
              type="button"
              className={chip(category === c.value)}
              aria-pressed={category === c.value}
              onClick={() => setCategory(c.value)}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <label className="relative flex-1 lg:w-72 lg:flex-none">
            <span className="sr-only">{t("searchPlaceholder", { count: notes.length })}</span>
            <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("searchPlaceholder", { count: notes.length })}
              className="h-9 w-full rounded-md border border-border bg-card pl-9 pr-3 font-mono text-xs text-foreground placeholder:text-faint focus-visible:border-primary/60 focus-visible:outline-none"
            />
          </label>
          <span className="h-9 shrink-0 rounded-md border border-border px-3 font-mono text-xs leading-9 text-muted-foreground" aria-live="polite">
            {t("count", { count: filtered.length })}
          </span>
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="rounded-md border border-dashed border-border py-16 text-center font-mono text-sm text-muted-foreground">
          {t("empty")}
        </p>
      ) : (
        <NoteList notes={filtered} />
      )}
    </div>
  );
}
