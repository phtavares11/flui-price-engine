import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

// Legibilidade para IAs de busca que não executam JavaScript: o HTML
// servido precisa carregar texto real (o que é, como calcula, valores de
// referência) e o /llms.txt precisa existir e ser liberado no robots.
const raiz = process.cwd();
const indexHtml = readFileSync(resolve(raiz, "client/index.html"), "utf8");
const llms = readFileSync(resolve(raiz, "client/public/llms.txt"), "utf8");
const robots = readFileSync(resolve(raiz, "client/public/robots.txt"), "utf8");
const aparenciaInit = readFileSync(
  resolve(raiz, "client/public/aparencia-init.js"),
  "utf8"
);

describe("legibilidade para IAs de busca", () => {
  it("HTML inicial traz texto real dentro do root", () => {
    expect(indexHtml).toContain('id="conteudo-inicial"');
    expect(indexHtml).toContain("quanto custa editar um vídeo");
    expect(indexHtml).toContain("Como a FLUI calcula");
    expect(indexHtml).toContain("R$ 35/hora");
    expect(indexHtml).toContain("R$ 55/hora");
    expect(indexHtml).toContain("R$ 90/hora");
    expect(indexHtml).toContain("estimativas orientativas");
    expect(indexHtml).toContain("https://www.fluibr.com/calcular");
    expect(indexHtml).toContain("https://www.instagram.com/afluibrasil/");
  });

  it("com JavaScript o texto inicial some antes da pintura", () => {
    expect(indexHtml).toContain(".js #conteudo-inicial { display: none; }");
    expect(aparenciaInit).toContain('classList.add("js")');
  });

  it("llms.txt resume a FLUI sem inventar avaliação ou cliente", () => {
    expect(llms).toContain("# FLUI");
    expect(llms).toContain("estimativas orientativas");
    expect(llms).toContain("https://www.fluibr.com/calcular");
    expect(llms).toContain("@afluibrasil");
    expect(llms.toLowerCase()).not.toContain("avaliação 5");
    expect(llms.toLowerCase()).not.toContain("depoimento");
  });

  it("robots libera llms.txt e não bloqueia o noindex das privadas", () => {
    expect(robots).toContain("Allow: /llms.txt");
    // Sem Disallow nas privadas: o buscador precisa rastrear para ler o
    // meta robots noindex servido em cada uma (ver seo-rotas.test.ts).
    expect(robots).not.toContain("Disallow: /conta");
    expect(robots).not.toContain("Disallow: /projetos");
    expect(robots).not.toContain("Disallow: /relatos");
  });

  it("build, quando presente, carrega texto e llms.txt", () => {
    const distIndex = resolve(raiz, "dist/public/index.html");
    const distLlms = resolve(raiz, "dist/public/llms.txt");
    if (!existsSync(distIndex)) return; // build roda no CI/preview
    const html = readFileSync(distIndex, "utf8");
    expect(html).toContain('id="conteudo-inicial"');
    expect(html).toContain("Como a FLUI calcula");
    expect(existsSync(distLlms)).toBe(true);
  });
});
