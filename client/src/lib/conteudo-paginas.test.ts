import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
// @ts-ignore — script .mjs de build, sem tipos; testado pelo comportamento.
// eslint-disable-next-line import/no-unresolved
import { gerarVariantes } from "../../../scripts/gerar-rotas-seo.mjs";

// Conteúdo aprovado pelo Paulo em 2027-01-01: "Entenda a FLUI" na home e
// "Como funciona o cálculo" em /calcular, abaixo da dobra, com o mesmo
// texto servido sem JavaScript por rota (fonte única em
// shared/conteudo-paginas.mjs). Exemplos reproduzidos no motor
// pricing-v3.1.0-beta; os valores dourados vivem em engine.test.ts.
const raiz = process.cwd();
const indexHtml = readFileSync(resolve(raiz, "client/index.html"), "utf8");
const llms = readFileSync(resolve(raiz, "client/public/llms.txt"), "utf8");
const componente = readFileSync(
  resolve(raiz, "client/src/components/flui/ConteudoPaginas.tsx"),
  "utf8"
);
const variantes: Map<string, string> = gerarVariantes(indexHtml);
const home = variantes.get("index.html")!;
const calcular = variantes.get("calcular/index.html")!;

describe("conteúdo das páginas (visível e sem JS)", () => {
  it("home sem JS traz Entenda a FLUI com os cinco blocos e a nota", () => {
    expect(home).toContain("Entenda a FLUI");
    expect(home).toContain("Preço justo não nasce de um chute");
    for (const bloco of [
      "O problema que a FLUI resolve",
      "Por que precificar um projeto digital é difícil",
      "Como a FLUI transforma escopo em esforço, e esforço em preço",
      "Para quem a FLUI foi feita",
      "O que diferencia a metodologia FLUI",
    ]) {
      expect(home).toContain(bloco);
    }
    expect(home).toContain("Preço justo dos dois lados");
    expect(home).toContain("hipervalorizar o mercado de edição");
    expect(home).toContain("Valores de referência");
  });

  it("/calcular sem JS traz metodologia, urgência, confiança e nota", () => {
    expect(calcular).toContain("Como funciona o cálculo");
    for (const bloco of [
      "Da definição do projeto ao preço, em etapas",
      "Variáveis consideradas",
      "Como o tempo influencia o preço",
      "Urgência: quando o prazo pesa no preço",
      "Como interpretar o resultado",
      "O que a confiança mede — e o que ela não promete",
      "Exemplos práticos",
      "Perguntas frequentes",
    ]) {
      expect(calcular).toContain(bloco);
    }
    expect(calcular).toContain("Uma nota sobre imparcialidade");
    expect(calcular).toContain("Até 5,5 horas por dia");
    expect(calcular).toContain("confiança alta não é");
    // Não repete o texto da home.
    expect(calcular).not.toContain("Preço justo dos dois lados");
    expect(home).not.toContain("Urgência: quando o prazo pesa");
  });

  it("exemplos publicados são os reproduzidos no motor", () => {
    for (const trecho of [
      "pricing-v3.1.0-beta",
      "Vídeo típico de canal — 12 minutos, R$ 470",
      "O mesmo vídeo, com pressa — R$ 530",
      "Projeto difícil viável — 20 minutos, R$ 2.950",
      "9,5 horas e R$ 570",
      "Vídeo curto avulso — 45 segundos, R$ 180",
      "Pacote de 12 vídeos curtos — R$ 1.110 a R$ 1.630",
      "R$ 1.360",
      "Como conferir:",
    ]) {
      expect(calcular).toContain(trecho);
    }
  });

  it("FAQ completo no HTML, em acordeão acessível", () => {
    expect(calcular).toContain("<details>");
    expect(calcular).toContain("A FLUI cobra pelo cálculo? Precisa de login?");
    expect(calcular).toContain(
      "O que significa a confiança alta, média ou baixa do resultado?"
    );
    expect(calcular).toContain("E se o projeto mudar depois da estimativa?");
    expect(componente).toContain('className="faq-item"');
    expect(componente).toContain("<summary>");
  });

  it("seções visíveis têm âncoras e llms.txt aponta para elas", () => {
    expect(componente).toContain('id="entenda-a-flui"');
    expect(componente).toContain('id="como-funciona"');
    expect(llms).toContain("https://www.fluibr.com/#entenda-a-flui");
    expect(llms).toContain("https://www.fluibr.com/calcular#como-funciona");
  });

  it("build, quando presente, serve o conteúdo por rota", () => {
    const dist = resolve(raiz, "dist/public");
    if (!existsSync(resolve(dist, "index.html"))) return; // build roda no CI
    const homeBuild = readFileSync(resolve(dist, "index.html"), "utf8");
    const calcularBuild = readFileSync(
      resolve(dist, "calcular/index.html"),
      "utf8"
    );
    expect(homeBuild).toContain("Preço justo dos dois lados");
    expect(calcularBuild).toContain("Urgência: quando o prazo pesa");
    expect(calcularBuild).toContain("R$ 2.950");
  });
});
