import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/admin-session";
import { cn } from "@/lib/utils";
import { getStudioSettings } from "@/lib/studio/settings";
import { StudioHeader } from "@/components/admin/studio/studio-header";
import { SettingsForm } from "@/components/admin/studio/settings-form";
import { panelClass } from "@/components/admin/studio/ui";

export const metadata: Metadata = { title: "Configurações · Studio" };

export default async function StudioSettingsPage() {
  await requireAdminSession();
  const settings = await getStudioSettings();
  const tokenSet = Boolean(process.env.STUDIO_API_TOKEN);

  return (
    <div className="max-w-4xl px-8 py-10">
      <StudioHeader active="/admin/studio/settings" title="Configurações" />

      <section className="mb-10">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-white/40">Checagem de vazamento e horário</h2>
        <SettingsForm blocklist={settings.blocklist} defaultHour={settings.defaultHour} />
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-white/40">Claude na sua máquina</h2>
        <div className={cn(panelClass, "space-y-3 p-4 text-sm text-white/60")}>
          <p className="flex items-center gap-2">
            <span className={cn("h-2 w-2 rounded-full", tokenSet ? "bg-emerald-400" : "bg-red-400")} />
            <code className="text-white/80">STUDIO_API_TOKEN</code>
            <span className="text-xs text-white/30">{tokenSet ? "configurado" : "falta configurar no servidor"}</span>
          </p>
          <p>
            As skills <code>/capturar-insights</code> (manda ideias para cá) e <code>/publicar-posts</code> (lê os posts
            aprovados, abre o LinkedIn ou o X no seu Chrome e marca como publicado) usam esse token, lido de{" "}
            <code>~/.config/studio/config.json</code>.
          </p>
          <p className="text-xs text-white/30">
            Nenhuma rede é integrada por API: nada sai daqui sozinho. Cada post é publicado por você ou pelo Claude, com a
            sua confirmação.
          </p>
        </div>
      </section>
    </div>
  );
}
