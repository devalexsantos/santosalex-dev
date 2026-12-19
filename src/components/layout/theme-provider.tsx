"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";

/**
 * next-themes renders an inline <script> that applies the theme before
 * paint. It only needs to run from the server HTML; when React renders it on
 * the client (e.g. the root [locale] layout re-rendering on a language switch)
 * it never executes, and React 19 warns about it. Marking the client copy as a
 * data block (non-JS type) silences that warning; the server copy keeps the
 * default type and still runs. The script has suppressHydrationWarning, so
 * the differing attribute does not cause a hydration error.
 */
const scriptProps =
  typeof window === "undefined" ? undefined : { type: "application/json" };

/** Noir (dark, default) / Paper (light). Theme is applied as a class on <html>. */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="dark"
      enableSystem={false}
      themes={["dark", "light"]}
      disableTransitionOnChange
      scriptProps={scriptProps}
    >
      {children}
    </NextThemesProvider>
  );
}
