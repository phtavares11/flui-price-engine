import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

// SEO preparado para o domínio definitivo. Este teste só deve passar a
// valer em produção depois que fluibr.com estiver comprado e conectado
// na Vercel — por isso a branch/PR fica em draft até lá.
const raiz = process.cwd();
const robots = readFileSync(resolve(raiz, "client/public/robots.txt"), "utf8");
const sitemap = readFileSync(
  resolve(raiz, "client/public/sitemap.xml"),
  "utf8"
);
const indexHtml = readFileSync(resolve(raiz, "client/index.html"), "utf8");

describe("SEO preparado (fluibr.com)", () => {
  it("robots libera públicas e protege rotas privadas", () => {
    expect(robots).toContain("Allow: /");
    expect(robots).toContain("Disallow: /conta");
    expect(robots).toContain("Disallow: /projetos");
    expect(robots).toContain("Disallow: /relatos");
    expect(robots).toContain("Sitemap: https://fluibr.com/sitemap.xml");
  });

  it("sitemap só com páginas públicas do domínio definitivo", () => {
    expect(sitemap).toContain("<loc>https://fluibr.com/</loc>");
    expect(sitemap).toContain("<loc>https://fluibr.com/calcular</loc>");
    expect(sitemap).toContain("<loc>https://fluibr.com/privacidade</loc>");
    expect(sitemap).not.toContain("/conta");
    expect(sitemap).not.toContain("/projetos");
    expect(sitemap).not.toContain("/relatos");
    expect(sitemap).not.toContain("vercel.app");
  });

  it("canonical, Open Graph e Twitter apontando para fluibr.com", () => {
    expect(indexHtml).toContain(
      '<link rel="canonical" href="https://fluibr.com/" />'
    );
    expect(indexHtml).toContain(
      'property="og:url" content="https://fluibr.com/"'
    );
    expect(indexHtml).toContain(
      'property="og:image" content="https://fluibr.com/images/flui-hero.webp"'
    );
    expect(indexHtml).toContain(
      'name="twitter:card" content="summary_large_image"'
    );
    expect(indexHtml).not.toContain("vercel.app");
  });

  it("dados estruturados válidos, sem avaliação ou preço inventados", () => {
    const match = indexHtml.match(
      /<script type="application\/ld\+json">([\s\S]*?)<\/script>/
    );
    expect(match).toBeTruthy();
    const dados = JSON.parse(match![1]);
    expect(dados["@type"]).toBe("WebApplication");
    expect(dados.url).toBe("https://fluibr.com/");
    expect(dados.aggregateRating).toBeUndefined();
    expect(dados.offers).toBeUndefined();
    expect(dados.review).toBeUndefined();
  });
});
