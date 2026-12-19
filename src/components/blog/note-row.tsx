import { ArrowUpRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export interface NoteRowData {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  /** Already localized category label. */
  categoryLabel: string;
  /** ISO date (YYYY-MM-DD) or null. */
  date: string | null;
  /** Already localized reading time, e.g. "8 min". */
  readingTime: string | null;
}

/** One entry of the notes index: date · title · excerpt · meta. */
export function NoteRow({ note, showExcerpt = true }: { note: NoteRowData; showExcerpt?: boolean }) {
  return (
    <li className="group relative border-b border-border">
      <div className="grid gap-x-8 gap-y-2 py-6 sm:grid-cols-[7.5rem_1fr_auto] sm:items-baseline">
        <time
          dateTime={note.date ?? undefined}
          className="font-mono text-xs text-faint"
        >
          {note.date ?? "—"}
        </time>

        <div className="min-w-0">
          <h3 className="font-heading text-xl leading-snug text-foreground transition-colors group-hover:text-primary sm:text-2xl">
            <Link
              href={`/build-notes/${note.slug}`}
              className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring/50"
            >
              {note.title}
            </Link>
          </h3>
          {showExcerpt && note.excerpt && (
            <p className="mt-2 line-clamp-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              {note.excerpt}
            </p>
          )}
        </div>

        <div className="flex items-center gap-3 font-mono text-[0.6875rem] text-faint sm:justify-end">
          <span className="uppercase tracking-wider">{note.categoryLabel}</span>
          {note.readingTime && <span>· {note.readingTime}</span>}
          <ArrowUpRight
            aria-hidden
            className={cn(
              "hidden h-3.5 w-3.5 text-primary opacity-0 transition-opacity group-hover:opacity-100 sm:block",
            )}
          />
        </div>
      </div>
    </li>
  );
}

export function NoteList({ notes, showExcerpt }: { notes: NoteRowData[]; showExcerpt?: boolean }) {
  return (
    <ul className="border-t border-border">
      {notes.map((n) => (
        <NoteRow key={n.id} note={n} showExcerpt={showExcerpt} />
      ))}
    </ul>
  );
}
