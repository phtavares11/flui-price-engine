import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

// Trava os cabeçalhos de segurança do vercel.json: se alguém afrouxar a CSP
// ou remover um cabeçalho sem querer, este teste quebra antes do deploy.
const raiz = process.cwd();
const vercel = JSON.parse(readFileSync(resolve(raiz, "vercel.json"), "utf8"));
const indexHtml = readFileSync(resolve(raiz, "client/index.html"), "utf8");

function cabecalhos(): Record<string, string> {
  const regra = (vercel.headers ?? []).find(
    (h: { source: string }) => h.source === "/(.*)"
  );
  expect(regra, "regra de cabeçalhos para /(.*)").toBeTruthy();
  return Object.fromEntries(
    regra.headers.map((h: { key: string; value: string }) => [h.key, h.value])
  );
}

describe("cabeçalhos de segurança (vercel.json)", () => {
  it("mantém rewrites só das rotas conhecidas do SPA (resto é 404)", () => {
    // Fase 2 do SEO: sem rewrite curinga, URL desconhecida responde 404
    // de verdade; cada rota conhecida serve sua variante estática.
    expect(vercel.rewrites).toContainEqual({
      source: "/calcular",
      destination: "/calcular/index.html",
    });
    expect(
      vercel.rewrites.map((r: { source: string }) => r.source)
    ).not.toContain("/(.*)");
  });

  it("CSP restritiva, mas compatível com Supabase e Google Fonts", () => {
    const csp = cabecalhos()["Content-Security-Policy"];
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("script-src 'self'");
    expect(csp).not.toContain("script-src 'self' 'unsafe-inline'");
    expect(csp).not.toContain("'unsafe-eval'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("form-action 'self'");
    // Login/banco e fontes reais da FLUI precisam continuar carregando.
    expect(csp).toContain("https://*.supabase.co");
    expect(csp).toContain("wss://*.supabase.co");
    expect(csp).toContain("https://fonts.googleapis.com");
    expect(csp).toContain("https://fonts.gstatic.com");
  });

  it("cabeçalhos complementares presentes", () => {
    const h = cabecalhos();
    expect(h["X-Content-Type-Options"]).toBe("nosniff");
    expect(h["X-Frame-Options"]).toBe("DENY");
    expect(h["Referrer-Policy"]).toBe("strict-origin-when-cross-origin");
    expect(h["Permissions-Policy"]).toContain("camera=()");
    expect(h["Permissions-Policy"]).toContain("microphone=()");
    expect(h["Permissions-Policy"]).toContain("geolocation=()");
    expect(h["Cross-Origin-Opener-Policy"]).toBe("same-origin");
    expect(h["Cross-Origin-Resource-Policy"]).toBe("same-origin");
  });

  it("index.html sem script inline (tema em arquivo próprio)", () => {
    expect(indexHtml).toContain('<script src="/aparencia-init.js"></script>');
    // application/ld+json é bloco de dados (SEO), não script executável.
    const scripts =
      indexHtml.match(
        /<script(?![^>]*\bsrc=)(?![^>]*type="application\/ld\+json")[^>]*>/g,
      ) ?? [];
    expect(scripts).toEqual([]);
    // Fontes originais preservadas.
    expect(indexHtml).toContain("Space+Grotesk");
    expect(indexHtml).toContain("DM+Sans");
    expect(indexHtml).toContain("IBM+Plex+Mono");
  });
});
