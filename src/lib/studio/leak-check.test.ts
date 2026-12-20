import { describe, expect, it } from "vitest";
import { checkLeaks, checkLeaksIn, formatFindings } from "./leak-check";

describe("checkLeaks", () => {
  it("passes clean, generalized text", () => {
    const text =
      "Em um produto financeiro grande, documentar componentes no Storybook cortou o tempo de review. github.com/devalexsantos/claudin";
    expect(checkLeaks(text, { blocklist: ["Acme"] })).toEqual([]);
  });

  it("flags blocklist terms case- and accent-insensitively, on word boundaries", () => {
    const findings = checkLeaks("Migrei o PORTAL-ÁGIL da acme ontem", {
      blocklist: ["portal-agil", "Acme"],
    });
    expect(findings.map((f) => f.match)).toEqual(["portal-agil", "Acme"]);
  });

  it("does not flag a blocklist term that is only part of another word", () => {
    expect(checkLeaks("Usei acmerica como exemplo", { blocklist: ["acme"] })).toEqual([]);
  });

  it("ignores empty blocklist lines", () => {
    expect(checkLeaks("texto qualquer", { blocklist: ["", "   "] })).toEqual([]);
  });

  it("flags IPs, internal hosts and e-mails", () => {
    const kinds = checkLeaks(
      "O serviço em 10.0.3.12 fala com api.payments.internal e avisa joao@empresa.com.br",
    ).map((f) => f.kind);
    expect(kinds).toEqual(expect.arrayContaining(["ip", "internal_host", "email"]));
  });

  it("flags secrets without echoing them whole", () => {
    const [finding] = checkLeaks("token: ghp_abcdefghijklmnopqrstuvwxyz123456");
    expect(finding.kind).toBe("secret");
    expect(finding.match).not.toContain("abcdefghijklmnop");
  });

  it("flags URLs outside the allowlist and allows subdomains of allowed ones", () => {
    const findings = checkLeaks(
      "Veja https://gitlab.empresa.com.br/time/repo e https://www.santosalex.dev/pt-BR/claudin",
    );
    expect(findings).toHaveLength(1);
    expect(findings[0]).toMatchObject({ kind: "url" });
    expect(findings[0].match).toContain("gitlab.empresa.com.br");
  });

  it("deduplicates repeated findings", () => {
    expect(checkLeaks("Acme, acme e ACME", { blocklist: ["acme"] })).toHaveLength(1);
  });
});

describe("checkLeaksIn / formatFindings", () => {
  it("checks several fields and formats a readable message", () => {
    const findings = checkLeaksIn(["ok", null, "servidor 192.168.0.1"], {});
    expect(formatFindings(findings)).toBe("IP: 192.168.0.1");
  });
});
