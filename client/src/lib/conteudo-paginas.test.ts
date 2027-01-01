import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
// @ts-ignore — script .mjs de build, sem tipos; testado pelo comportamento.
// eslint-disable-next-line import/no-unresolved
import { gerarVariantes } from "../../../scripts/gerar-rotas-seo.mjs";
// @ts-ignore — fonte única .mjs, sem tipos; testada pelo conteúdo.
import { CONTEUDO_HOME } from "../../../shared/conteudo-paginas.mjs";

// Conteúdo aprovado pelo Paulo em 2027-01-01 e revisado no mesmo dia:
// "Entenda a FLUI" em carrossel expansível na home, "Como funciona o cálculo" em
// /calcular e FAQ expandido em /faq, abaixo da dobra, com o mesmo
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
const css = readFileSync(resolve(raiz, "client/src/index.css"), "utf8");
const paginaFaq = readFileSync(
  resolve(raiz, "client/src/pages/Faq.tsx"),
  "utf8"
);
const experiencia = readFileSync(
  resolve(raiz, "client/src/pages/FluiExperience.tsx"),
  "utf8"
);
const privacidade = readFileSync(
  resolve(raiz, "client/src/pages/Privacy.tsx"),
  "utf8"
);
const variantes: Map<string, string> = gerarVariantes(indexHtml);
const home = variantes.get("index.html")!;
const calcular = variantes.get("calcular/index.html")!;
const faq = variantes.get("faq/index.html")!;

describe("conteúdo das páginas (visível e sem JS)", () => {
  it("home sem JS traz os cards intermediários da seção 05, com nota e links", () => {
    expect(home).toContain("Entenda a FLUI");
    expect(home).toContain("Preço justo não nasce de um chute");
    // Cinco temas em versão intermediária dos textos aprovados: substância
    // para preencher o card sem vão grande, sem voltar ao texto longo que
    // poluía a rolagem (equilíbrio pedido pelo Paulo em 2027-01-01). O
    // conteúdo completo vive em /calcular#como-funciona e /faq.
    expect(CONTEUDO_HOME).toHaveLength(5);
    for (const cartao of CONTEUDO_HOME) {
      const caracteres = cartao.texto.replaceAll("**", "").length;
      expect(caracteres).toBeGreaterThanOrEqual(380);
      expect(caracteres).toBeLessThanOrEqual(440);
      expect(home).toContain(cartao.titulo);
    }
    for (const bloco of [
      "O problema que a FLUI resolve",
      "Por que precificar é difícil",
      "Escopo vira esforço, esforço vira preço",
      "Para quem a FLUI foi feita",
      "O diferencial da FLUI",
    ]) {
      expect(home).toContain(bloco);
    }
    expect(home).toContain("Preço justo dos dois lados");
    expect(home).toContain("sem hipervalorizar nem desvalorizar o mercado");
    // Informação recuperada dos textos aprovados, sem o texto longo inteiro.
    expect(home).toContain("negociação no escuro");
    expect(home).toContain("não o tamanho do trabalho");
    expect(home).toContain("cada número tem um porquê");
    expect(home).not.toContain("hipóteses declaradas de um produto ainda em beta");
    expect(home).toContain("Valores de referência");
    expect(home).toContain('href="https://www.fluibr.com/faq"');
    expect(home).toContain('href="https://www.fluibr.com/calcular#como-funciona"');
    // Carrossel expansível: card ativo largo, faixas com rótulo vertical,
    // toque/teclado, sem autoplay e sem rolagem interna nos cards.
    expect(componente).toContain('aria-roledescription="carrossel expansível"');
    expect(componente).toContain("conteudo-expansivel-card");
    expect(componente).toContain("aria-expanded={ativo}");
    expect(componente).toContain("conteudo-expansivel-rotulo");
    // Sem símbolos nas faixas: número da etapa e rótulo orientam (Paulo).
    expect(componente).toContain("conteudo-expansivel-faixa-numero");
    expect(componente).not.toContain("conteudo-expansivel-icone");
    expect(css).not.toContain("conteudo-expansivel-icone");
    expect(componente).toContain('aria-label="Etapa anterior"');
    expect(componente).toContain('aria-label="Próxima etapa"');
    expect(componente).toContain("conteudo-carrossel-indicadores");
    expect(componente).not.toContain("setInterval");
    expect(componente).not.toContain("conteudo-carrossel-trilho");
    expect(css).toContain("touch-action: pan-y");
    expect(css).toContain("writing-mode: vertical-rl");
    const blocoCss = css.slice(
      css.indexOf("/* Carrossel expansível da home"),
      css.indexOf(".conteudo-resumo-acoes")
    );
    expect(blocoCss).not.toContain("overflow-y: auto");
    expect(blocoCss).not.toContain("overflow-x: auto");
    expect(blocoCss).toContain("height: 354px");
    expect(blocoCss).toContain("height: 457px");
    // Grade interna fixa a partir do topo (especificação do Paulo):
    // nada centralizado pelo tamanho do texto, título com espaço de
    // duas linhas para o texto começar sempre na mesma altura.
    expect(blocoCss).toContain("justify-content: flex-start");
    expect(blocoCss).not.toContain("justify-content: flex-end");
    expect(blocoCss).toContain("min-height: calc(2 * 1.02em)");
    // Indicadores são bolinhas tocáveis, não retângulos/pílulas (Paulo).
    expect(css).toContain(
      ".conteudo-carrossel-indicadores button { position: relative; width: 44px; height: 44px;"
    );
    expect(css).toContain(
      ".conteudo-carrossel-indicadores button::after"
    );
    expect(css).toContain("width: 8px; height: 8px; border-radius: 50%");
    expect(css).toContain(
      ".conteudo-carrossel-indicadores button.ativo::after"
    );
    expect(css).not.toContain(
      ".conteudo-carrossel-indicadores button { width: 28px; height: 6px;"
    );
    // Links secundários reutilizam o padrão existente da FLUI
    // ("Começar de novo" azul / "Voltar" cinza), sem o sublinhado pesado
    // do line-button que destoava nos prints do Paulo.
    expect(componente).not.toContain('className="line-button"');
    expect(paginaFaq).not.toContain('className="line-button"');
    expect(componente).toContain(
      '<Link href="/calcular#como-funciona" className="draft-reset-button">'
    );
    expect(componente).toContain(
      '<Link href="/faq" className="back-link">'
    );
    expect(paginaFaq).toContain(
      '<Link href="/calcular#como-funciona" className="back-link">'
    );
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
      "Ficou alguma dúvida?",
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

  it("/faq sem JS traz FAQ expandido agrupado, em acordeão acessível", () => {
    expect(faq).toContain("<h1>Perguntas frequentes — FLUI</h1>");
    for (const grupo of [
      "Começando",
      "Preço e escopo",
      "Prazo, urgência e confiança",
      "Vídeos curtos, pacotes e motion",
      "Conta, projetos e relatos",
    ]) {
      expect(faq).toContain(grupo);
    }
    expect(faq).toContain("<details>");
    expect(faq).toContain("A FLUI cobra pelo cálculo? Precisa de login?");
    expect(faq).toContain("Material desorganizado encarece mesmo?");
    expect(faq).toContain("O que acontece acima de 14 horas por dia?");
    expect(faq).toContain("Quem decide quanto motion o vídeo vai ter?");
    expect(faq).toContain("Para que servem os relatos de projetos reais?");
    expect(faq).toContain("E se o projeto mudar depois da estimativa?");
    // 25 perguntas no HTML e no FAQPage estruturado.
    expect(faq.match(/<details>/g)).toHaveLength(25);
    expect(faq).toContain('"@type":"FAQPage"');
    expect(paginaFaq).toContain('className="faq-item"');
    expect(paginaFaq).toContain("<summary>");
    // FAQ saiu de /calcular, que só aponta para a página própria.
    expect(calcular).not.toContain("A FLUI cobra pelo cálculo?");
    expect(calcular).toContain('href="https://www.fluibr.com/faq"');
  });

  it("rodapés apontam para /faq sem perder o Instagram", () => {
    for (const fonte of [experiencia, privacidade, paginaFaq]) {
      expect(fonte).toContain('href="/faq"');
      expect(fonte).toContain("Perguntas frequentes");
      expect(fonte).toContain("@afluibrasil");
    }
  });

  it("seções visíveis têm âncoras e llms.txt aponta para elas", () => {
    expect(componente).toContain('id="entenda-a-flui"');
    expect(componente).toContain('id="como-funciona"');
    expect(llms).toContain("https://www.fluibr.com/#entenda-a-flui");
    expect(llms).toContain("https://www.fluibr.com/calcular#como-funciona");
    expect(llms).toContain("https://www.fluibr.com/faq");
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
    const faqBuild = readFileSync(resolve(dist, "faq/index.html"), "utf8");
    expect(faqBuild).toContain("Perguntas frequentes — FLUI");
    expect(calcularBuild).toContain("Urgência: quando o prazo pesa");
    expect(calcularBuild).toContain("R$ 2.950");
  });
});
