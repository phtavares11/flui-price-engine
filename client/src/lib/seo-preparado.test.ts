import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

// SEO do domínio definitivo. fluibr.com redireciona para
// www.fluibr.com, que é o host canônico publicado na Vercel.
const raiz = process.cwd();
const robots = readFileSync(resolve(raiz, "client/public/robots.txt"), "utf8");
const sitemap = readFileSync(
  resolve(raiz, "client/public/sitemap.xml"),
  "utf8"
);
const indexHtml = readFileSync(resolve(raiz, "client/index.html"), "utf8");

describe("SEO (www.fluibr.com)", () => {
  it("robots libera públicas e deixa o noindex das privadas ser lido", () => {
    expect(robots).toContain("Allow: /");
    expect(robots).not.toContain("Disallow: /conta");
    expect(robots).not.toContain("Disallow: /projetos");
    expect(robots).not.toContain("Disallow: /relatos");
    expect(robots).toContain("Sitemap: https://www.fluibr.com/sitemap.xml");
  });

  it("sitemap só com páginas públicas do domínio definitivo", () => {
    expect(sitemap).toContain("<loc>https://www.fluibr.com/</loc>");
    expect(sitemap).toContain("<loc>https://www.fluibr.com/calcular</loc>");
    expect(sitemap).toContain("<loc>https://www.fluibr.com/privacidade</loc>");
    expect(sitemap).not.toContain("/conta");
    expect(sitemap).not.toContain("/projetos");
    expect(sitemap).not.toContain("/relatos");
    expect(sitemap).not.toContain("vercel.app");
  });

  it("canonical, Open Graph e Twitter apontando para www.fluibr.com", () => {
    expect(indexHtml).toContain(
      '<link rel="canonical" href="https://www.fluibr.com/" />'
    );
    expect(indexHtml).toContain(
      'property="og:url" content="https://www.fluibr.com/"'
    );
    expect(indexHtml).toContain(
      'property="og:image" content="https://www.fluibr.com/images/flui-hero.webp"'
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
    const grafo = dados["@graph"];
    const porTipo = (tipo: string) =>
      grafo.find((item: { "@type": string }) => item["@type"] === tipo);
    const organizacao = porTipo("Organization");
    expect(organizacao.name).toBe("FLUI");
    expect(organizacao.url).toBe("https://www.fluibr.com/");
    expect(organizacao.logo.url).toBe(
      "https://www.fluibr.com/icon-512.png"
    );
    expect(organizacao.sameAs).toEqual([
      "https://www.instagram.com/afluibrasil/",
    ]);
    const site = porTipo("WebSite");
    expect(site.name).toBe("FLUI");
    expect(site.url).toBe("https://www.fluibr.com/");
    const app = porTipo("WebApplication");
    expect(app.url).toBe("https://www.fluibr.com/");
    expect(app.sameAs).toEqual(["https://www.instagram.com/afluibrasil/"]);
    for (const item of grafo) {
      expect(item.aggregateRating).toBeUndefined();
      expect(item.offers).toBeUndefined();
      expect(item.review).toBeUndefined();
    }
  });
});
