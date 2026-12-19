/** Public profile links and contact, shared by navbar, footer and about. */
export const SITE_LINKS = {
  github: "https://github.com/devalexsantos",
  linkedin: "https://www.linkedin.com/in/devalexsantos/",
  email: "devalexsantos@gmail.com",
} as const;

/** Primary navigation (locale-relative paths). */
export const NAV_LINKS = [
  { labelKey: "home", href: "/" },
  { labelKey: "notes", href: "/build-notes" },
  { labelKey: "projects", href: "/projects" },
  { labelKey: "about", href: "/about" },
] as const;

export function isActivePath(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}
