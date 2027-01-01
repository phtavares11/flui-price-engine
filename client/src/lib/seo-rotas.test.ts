import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
// @ts-ignore — script .mjs de build, sem tipos; testado pelo comportamento.
// eslint-disable-next-line import/no-unresolved
import { gerarVariantes } from "../../../scripts/gerar-rotas-seo.mjs";
// @ts-ignore — idem, script .mjs de build.
// eslint-disable-next-line import/no-unresolved
import { gerarIcones } from "../../../scripts/gerar-icones.mjs";

// Fase 2 do SEO: cada rota conhecida serve seu próprio head sem JS.
// /calcular é página própria indexável (decisão do Paulo, 2027-01-01);
// privadas servem noindex legível; URL desconhecida vira 404 de verdade.
const raiz = process.cwd();
const indexHtml = readFileSync(resolve(raiz, "client/index.html"), "utf8");
const robots = readFileSync(resolve(raiz, "client/public/robots.txt"), "utf8");
const sitemap = readFileSync(
  resolve(raiz, "client/public/sitemap.xml"),
  "utf8"
);
const vercel = JSON.parse(readFileSync(resolve(raiz, "vercel.json"), "utf8"));
const variantes: Map<string, string> = gerarVariantes(indexHtml);

describe("SEO por rota (variantes estáticas)", () => {
  it("/calcular é página própria indexável, com canonical dela", () => {
    const html = variantes.get("calcular/index.html")!;
    expect(html).toContain(
      "<title>Calcular preço de edição de vídeo — FLUI</title>"
    );
    expect(html).toContain(
      '<link rel="canonical" href="https://www.fluibr.com/calcular" />'
    );
    expect(html).toContain('<meta name="robots" content="index, follow" />');
    expect(html).toContain(
      'property="og:url" content="https://www.fluibr.com/calcular"'
    );
    // Texto legível sem JS preservado, com o h1 da página.
    expect(html).toContain("<h1>Calcular preço de edição de vídeo</h1>");
    expect(html).toContain("Como funciona o cálculo");
  });

  it("/privacidade tem title e canonical próprios, sem apontar para a home", () => {
    const html = variantes.get("privacidade/index.html")!;
    expect(html).toContain("<title>Privacidade — FLUI</title>");
    expect(html).toContain(
      '<link rel="canonical" href="https://www.fluibr.com/privacidade" />'
    );
    expect(html).not.toContain(
      '<link rel="canonical" href="https://www.fluibr.com/" />'
    );
    expect(html).toContain("LGPD");
  });

  it("privadas servem noindex legível, sem canonical nem JSON-LD", () => {
    for (const rota of ["conta", "projetos", "relatos"]) {
      const html = variantes.get(`${rota}/index.html`)!;
      expect(html).toContain(
        '<meta name="robots" content="noindex, follow" />'
      );
      expect(html).not.toContain('rel="canonical"');
      expect(html).not.toContain("application/ld+json");
    }
  });

  it("404 tem variante própria com noindex e caminho para home e /calcular", () => {
    const html = variantes.get("404.html")!;
    expect(html).toContain("Página não encontrada");
    expect(html).toContain('<meta name="robots" content="noindex, follow" />');
    expect(html).toContain('href="https://www.fluibr.com/"');
    expect(html).toContain('href="https://www.fluibr.com/calcular"');
  });

  it("robots não bloqueia as privadas (noindex precisa ser lido)", () => {
    expect(robots).not.toContain("Disallow:");
    expect(robots).toContain("Sitemap: https://www.fluibr.com/sitemap.xml");
  });

  it("/faq é página própria indexável, com canonical e FAQPage", () => {
    const html = variantes.get("faq/index.html")!;
    expect(html).toContain("<title>Perguntas frequentes — FLUI</title>");
    expect(html).toContain(
      '<link rel="canonical" href="https://www.fluibr.com/faq" />'
    );
    expect(html).toContain('<meta name="robots" content="index, follow" />');
    expect(html).toContain(
      'property="og:url" content="https://www.fluibr.com/faq"'
    );
    expect(html).toContain('"@type":"FAQPage"');
  });

  it("sitemap só com as quatro URLs canônicas indexáveis", () => {
    const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
      (m) => m[1]
    );
    expect(locs).toEqual([
      "https://www.fluibr.com/",
      "https://www.fluibr.com/calcular",
      "https://www.fluibr.com/faq",
      "https://www.fluibr.com/privacidade",
    ]);
  });

  it("vercel.json sem rewrite curinga: só rotas conhecidas, resto é 404", () => {
    const fontes = vercel.rewrites.map((r: { source: string }) => r.source);
    expect(fontes).toEqual([
      "/calcular",
      "/privacidade",
      "/faq",
      "/conta",
      "/projetos",
      "/relatos",
    ]);
    expect(fontes).not.toContain("/(.*)");
    // Barra final redireciona para a forma canônica sem barra.
    const redirects = vercel.redirects.map(
      (r: { source: string; destination: string }) =>
        `${r.source}->${r.destination}`
    );
    expect(redirects).toContain("/calcular/->/calcular");
    expect(redirects).toContain("/privacidade/->/privacidade");
    expect(redirects).toContain("/faq/->/faq");
  });

  it("todas as variantes declaram favicon quadrado e identidade", () => {
    for (const html of variantes.values()) {
      expect(html).toContain(
        '<link rel="icon" type="image/png" sizes="48x48" href="/favicon-48.png" />'
      );
      expect(html).toContain('sizes="96x96" href="/favicon-96.png"');
      expect(html).toContain('sizes="192x192" href="/icon-192.png"');
      expect(html).toContain(
        '<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />'
      );
      expect(html).toContain('<link rel="manifest" href="/manifest.webmanifest" />');
      expect(html).toContain('<meta name="application-name" content="FLUI" />');
      // A logo branca sobre transparente não é mais o favicon.
      expect(html).not.toContain('rel="icon" type="image/png" href="/images/flui-logo.png"');
    }
    for (const rota of ["index.html", "calcular/index.html", "faq/index.html"]) {
      const html = variantes.get(rota)!.replaceAll(" ", "");
      expect(html).toContain('"@type":"Organization"');
      expect(html).toContain('"@type":"WebSite"');
      expect(html).toContain("https://www.fluibr.com/icon-512.png");
    }
  });

  it("ícones gerados da logo nos tamanhos declarados, sobre azul FLUI", () => {
    const logo = readFileSync(
      resolve(raiz, "client/public/images/flui-logo.png")
    );
    const icones: Map<string, Buffer> = gerarIcones(logo);
    const tamanhos: Record<string, number> = {
      "favicon-48.png": 48,
      "favicon-96.png": 96,
      "icon-192.png": 192,
      "icon-512.png": 512,
      "apple-touch-icon.png": 180,
    };
    for (const [arquivo, tamanho] of Object.entries(tamanhos)) {
      const png = icones.get(arquivo)!;
      // Cabeçalho PNG: largura e altura nos bytes 16-23, quadrado.
      expect(png.readUInt32BE(16)).toBe(tamanho);
      expect(png.readUInt32BE(20)).toBe(tamanho);
      expect(png.length).toBeGreaterThan(500);
    }
    const manifest = JSON.parse(
      readFileSync(resolve(raiz, "client/public/manifest.webmanifest"), "utf8")
    );
    expect(manifest.name).toBe("FLUI");
    expect(manifest.icons.map((i: { sizes: string }) => i.sizes)).toEqual([
      "192x192",
      "512x512",
    ]);
  });

  it("build, quando presente, gera as variantes em dist/public", () => {
    const dist = resolve(raiz, "dist/public");
    if (!existsSync(resolve(dist, "index.html"))) return; // build roda no CI
    for (const arquivo of variantes.keys()) {
      expect(existsSync(resolve(dist, arquivo))).toBe(true);
    }
    const calcular = readFileSync(
      resolve(dist, "calcular/index.html"),
      "utf8"
    );
    expect(calcular).toContain(
      '<link rel="canonical" href="https://www.fluibr.com/calcular" />'
    );
  });
});
