// Gera variantes estáticas do index.html por rota conhecida, cada uma com
// seu próprio <head> (title/description/canonical/OG/Twitter/robots), para
// buscadores e IAs sem JavaScript enxergarem metadados corretos por página.
// Roda pós-build (ver script "build" no package.json) sobre dist/public.
// A home continua sendo o index.html original; as demais rotas viram
// <rota>/index.html e o 404 vira 404.html (a Vercel serve com status 404).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  CONTEUDO_CALCULAR,
  CONTEUDO_HOME,
  EXEMPLOS,
  EXEMPLOS_INTRO,
  EXEMPLOS_NOTA,
  FAQ_FLUI,
  FAQ_GRUPOS,
} from "../shared/conteudo-paginas.mjs";

const HOST = "https://www.fluibr.com";

function trocar(html, padrao, substituto, rotulo) {
  if (!padrao.test(html)) {
    throw new Error(`gerar-rotas-seo: não encontrei ${rotulo} no index.html`);
  }
  return html.replace(padrao, substituto);
}

function aplicarHead(html, rota) {
  let saida = html;
  saida = trocar(saida, /<title>[^<]*<\/title>/, `<title>${rota.titulo}</title>`, "title");
  saida = trocar(
    saida,
    /<meta name="description" content="[^"]*" \/>/,
    `<meta name="description" content="${rota.descricao}" />`,
    "meta description"
  );
  if (rota.canonical) {
    saida = trocar(
      saida,
      /<link rel="canonical" href="[^"]*" \/>/,
      `<link rel="canonical" href="${rota.canonical}" />`,
      "canonical"
    );
  } else {
    saida = trocar(saida, /\s*<link rel="canonical" href="[^"]*" \/>/, "", "canonical");
  }
  saida = trocar(
    saida,
    /<meta name="robots" content="[^"]*" \/>/,
    `<meta name="robots" content="${rota.robots}" />`,
    "meta robots"
  );
  const sociais = [
    ["og:url", rota.canonical ?? `${HOST}/`],
    ["og:title", rota.tituloSocial ?? rota.titulo],
    ["og:description", rota.descricaoSocial ?? rota.descricao],
  ];
  for (const [propriedade, valor] of sociais) {
    saida = trocar(
      saida,
      new RegExp(`<meta property="${propriedade}" content="[^"]*" />`),
      `<meta property="${propriedade}" content="${valor}" />`,
      propriedade
    );
  }
  saida = trocar(
    saida,
    /<meta name="twitter:title" content="[^"]*" \/>/,
    `<meta name="twitter:title" content="${rota.tituloSocial ?? rota.titulo}" />`,
    "twitter:title"
  );
  saida = trocar(
    saida,
    /<meta name="twitter:description" content="[^"]*" \/>/,
    `<meta name="twitter:description" content="${rota.descricaoSocial ?? rota.descricao}" />`,
    "twitter:description"
  );
  if (rota.jsonLd) {
    saida = trocar(
      saida,
      /<script type="application\/ld\+json">[\s\S]*?<\/script>/,
      `<script type="application/ld+json">${JSON.stringify(rota.jsonLd)}</script>`,
      "JSON-LD"
    );
  } else if (!rota.dadosEstruturados) {
    saida = trocar(
      saida,
      /\s*<script type="application\/ld\+json">[\s\S]*?<\/script>/,
      "",
      "JSON-LD"
    );
  }
  if (rota.conteudoInicial) {
    saida = trocar(
      saida,
      /<main id="conteudo-inicial">[\s\S]*?<\/main>/,
      `<main id="conteudo-inicial">${rota.conteudoInicial}</main>`,
      "conteúdo inicial"
    );
  } else if (rota.tituloInicial) {
    saida = trocar(
      saida,
      /<h1>[^<]*<\/h1>/,
      `<h1>${rota.tituloInicial}</h1>`,
      "h1 inicial"
    );
  }
  return saida;
}

// Texto sem JavaScript das seções de conteúdo, a partir da mesma fonte
// única que a página visível usa (shared/conteudo-paginas.mjs): mesmo
// conteúdo, mesma ordem, nada escondido de buscador ou IA.
function escapar(texto) {
  return texto
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function inline(texto) {
  return escapar(texto).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
}

function blocosHtml(blocos) {
  return blocos
    .map((bloco) =>
      bloco.tipo === "lista"
        ? `<ul>${bloco.itens.map((item) => `<li>${inline(item)}</li>`).join("")}</ul>`
        : `<p>${inline(bloco.texto)}</p>`
    )
    .join("\n");
}

// Cards da home: mesma versão intermediária visível no carrossel expansível,
// com links para o conteúdo completo em /calcular e /faq.
function cartoesHomeHtml(cartoes) {
  return cartoes
    .map((cartao) => `<h3>${escapar(cartao.titulo)}</h3>\n<p>${inline(cartao.texto)}</p>`)
    .join("\n");
}

function secoesHtml(secoes) {
  return secoes
    .map((secao) => `<h3>${escapar(secao.titulo)}</h3>\n${blocosHtml(secao.blocos)}`)
    .join("\n");
}

const CONTEUDO_HOME_HTML = `
        <h1>FLUI — quanto custa editar um vídeo?</h1>
        <p>
          A FLUI é uma calculadora gratuita de preços de edição de vídeo,
          feita para quem quer contratar um editor e não sabe quanto pagar —
          e para editores que querem uma referência justa do próprio
          trabalho. A calculadora funciona sem login:
          <a href="${HOST}/calcular">calcular o preço de um projeto</a>.
        </p>
        <h2>Entenda a FLUI</h2>
        <p><strong>Preço justo não nasce de um chute. Nasce do escopo.</strong></p>
        ${cartoesHomeHtml(CONTEUDO_HOME)}
        <p>
          <a href="${HOST}/calcular">Calcular o valor do meu projeto</a>
        </p>
        <h2>Valores de referência</h2>
        <p>
          Exemplos gerados pelo motor atual da FLUI, para editor
          intermediário e prazo saudável. São estimativas orientativas para
          negociar com clareza, não preços fixos — o valor de um projeto
          concreto depende do escopo:
        </p>
        <ul>
          <li>Vídeo típico de canal no YouTube, 12 minutos: cerca de R$ 470.</li>
          <li>Vídeo curto avulso: cerca de R$ 180.</li>
          <li>Pacote de 12 vídeos curtos: cerca de R$ 1.110 com formato reaproveitado, até cerca de R$ 1.630 com vídeos independentes.</li>
          <li>Projeto difícil viável de 20 minutos, com motion elaborado e material desorganizado: cerca de R$ 2.950.</li>
        </ul>
        <p>
          Para estimar um projeto específico, use a
          <a href="${HOST}/calcular">calculadora da FLUI</a>, leia
          <a href="${HOST}/calcular#como-funciona">como funciona o cálculo</a>
          ou tire dúvidas nas
          <a href="${HOST}/faq">perguntas frequentes</a>.
          Resumo para assistentes de IA:
          <a href="${HOST}/llms.txt">llms.txt</a>.
          A FLUI também está no Instagram:
          <a href="https://www.instagram.com/afluibrasil/">@afluibrasil</a>.
          Privacidade:
          <a href="${HOST}/privacidade">fluibr.com/privacidade</a>.
        </p>
      `;

const CONTEUDO_CALCULAR_HTML = `
        <h1>Calcular preço de edição de vídeo</h1>
        <p>
          Calculadora gratuita da FLUI para vídeos longos de YouTube e
          vídeos curtos de Reels, Shorts e TikTok, avulsos ou em pacote,
          sem precisar de login. Abaixo, a metodologia completa da
          estimativa.
        </p>
        <h2>Como funciona o cálculo</h2>
        ${secoesHtml(CONTEUDO_CALCULAR)}
        <h3>Exemplos práticos</h3>
        <p>${inline(EXEMPLOS_INTRO)}</p>
        ${EXEMPLOS.map(
          (exemplo) =>
            `<h4>${escapar(exemplo.titulo)}</h4>\n${blocosHtml(exemplo.blocos)}`
        ).join("\n")}
        <p>${inline(EXEMPLOS_NOTA)}</p>
        <h3>Ficou alguma dúvida?</h3>
        <p>
          Prazo, urgência, confiança, pacotes, motion e revisões estão
          respondidos na página de
          <a href="${HOST}/faq">perguntas frequentes da FLUI</a>.
        </p>
        <p>
          Voltar para a <a href="${HOST}/">página inicial da FLUI</a> ou
          ler <a href="${HOST}/#entenda-a-flui">o que é a FLUI</a>.
          Resumo para assistentes de IA:
          <a href="${HOST}/llms.txt">llms.txt</a>.
        </p>
      `;


// Página /faq: mesmo conteúdo visível, agrupado, com FAQPage fiel às
// perguntas e respostas publicadas (sem promessa de rich result).
const CONTEUDO_FAQ_HTML = `
        <h1>Perguntas frequentes — FLUI</h1>
        <p>
          Dúvidas de quem precifica edição de vídeo: preço, prazo, urgência,
          confiança, pacotes e motion, para quem contrata e para quem cobra.
          O resultado da calculadora é uma estimativa orientativa, com as
          mesmas regras dos dois lados: sem hipervalorizar o mercado e sem
          desvalorizá-lo.
        </p>
        ${FAQ_GRUPOS.map(
          (grupo) =>
            `<h2>${escapar(grupo.titulo)}</h2>\n` +
            grupo.perguntas
              .map(
                (item) =>
                  `<details><summary>${escapar(item.pergunta)}</summary><p>${inline(item.resposta)}</p></details>`
              )
              .join("\n")
        ).join("\n")}
        <p>
          <a href="${HOST}/calcular">Calcular o valor do meu projeto</a> ou
          ler <a href="${HOST}/calcular#como-funciona">como funciona o cálculo</a>.
          Voltar para a <a href="${HOST}/">página inicial da FLUI</a>.
          Resumo para assistentes de IA:
          <a href="${HOST}/llms.txt">llms.txt</a>.
        </p>
      `;

// Identidade da FLUI para buscadores: mesma Organization/WebSite do
// index.html, para a /faq não perder a identidade ao trocar o JSON-LD.
const IDENTIDADE_JSON_LD = [
  {
    "@type": "Organization",
    "@id": `${HOST}/#organizacao`,
    name: "FLUI",
    url: `${HOST}/`,
    logo: {
      "@type": "ImageObject",
      url: `${HOST}/icon-512.png`,
      width: 512,
      height: 512,
    },
    sameAs: ["https://www.instagram.com/afluibrasil/"],
  },
  {
    "@type": "WebSite",
    "@id": `${HOST}/#site`,
    name: "FLUI",
    url: `${HOST}/`,
    inLanguage: "pt-BR",
    publisher: { "@id": `${HOST}/#organizacao` },
  },
];

const FAQ_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    ...IDENTIDADE_JSON_LD,
    {
      "@type": "FAQPage",
      inLanguage: "pt-BR",
      isPartOf: { "@id": `${HOST}/#site` },
      mainEntity: FAQ_FLUI.map((item) => ({
        "@type": "Question",
        name: item.pergunta,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.resposta.replaceAll("**", ""),
        },
      })),
    },
  ],
};

const ROTAS = [
  {
    arquivo: "index.html",
    titulo: "FLUI — Quanto custa editar um vídeo? Descubra o valor do seu projeto",
    descricao:
      "Descubra quanto custa editar um vídeo para YouTube ou vídeos curtos para Reels, Shorts e TikTok. Estimativa transparente, com prazo sugerido e sem precisar de login.",
    tituloSocial: "FLUI — Quanto custa editar um vídeo?",
    descricaoSocial:
      "Estimativa transparente para edição de vídeos longos e curtos, com prazo sugerido e sem precisar de login.",
    canonical: `${HOST}/`,
    robots: "index, follow",
    dadosEstruturados: true,
    conteudoInicial: CONTEUDO_HOME_HTML,
  },
  {
    arquivo: "calcular/index.html",
    titulo: "Calcular preço de edição de vídeo — FLUI",
    descricao:
      "Calcule quanto custa editar um vídeo para YouTube ou vídeos curtos para Reels, Shorts e TikTok. Estimativa transparente por horas, dificuldade e prazo, sem precisar de login.",
    canonical: `${HOST}/calcular`,
    robots: "index, follow",
    dadosEstruturados: true,
    conteudoInicial: CONTEUDO_CALCULAR_HTML,
  },
  {
    arquivo: "privacidade/index.html",
    titulo: "Privacidade — FLUI",
    descricao:
      "Como a FLUI trata seus dados: a calculadora funciona sem conta, e dados só são coletados quando você escolhe criar conta, salvar projetos ou enviar relatos. Seus direitos pela LGPD.",
    canonical: `${HOST}/privacidade`,
    robots: "index, follow",
    dadosEstruturados: false,
    conteudoInicial: `
        <h1>Privacidade — FLUI</h1>
        <p>
          Seus dados, sem letra miúda. A calculadora da FLUI é livre:
          estimar um preço não exige conta e não envia suas respostas para
          nenhum servidor. Só coletamos dados quando você escolhe criar
          conta, salvar projetos ou enviar relatos.
        </p>
        <p>
          A política completa explica o que a FLUI coleta, para que usa,
          onde os dados ficam e quais são os seus direitos pela LGPD,
          incluindo acesso, correção e exclusão dos seus dados.
        </p>
        <p>
          Voltar para a <a href="${HOST}/">página inicial da FLUI</a> ou
          <a href="${HOST}/calcular">calcular o preço de um projeto</a>.
        </p>
      `,
  },
  {
    arquivo: "faq/index.html",
    titulo: "Perguntas frequentes — FLUI",
    descricao:
      "Dúvidas sobre preço de edição de vídeo: como a FLUI calcula, prazo e urgência, confiança da estimativa, pacotes de vídeos curtos, motion e revisões.",
    canonical: `${HOST}/faq`,
    robots: "index, follow",
    dadosEstruturados: true,
    jsonLd: FAQ_JSON_LD,
    conteudoInicial: CONTEUDO_FAQ_HTML,
  },
  {
    arquivo: "conta/index.html",
    titulo: "Minha conta — FLUI",
    descricao: "Área de conta da FLUI: acesso aos seus projetos salvos e relatos.",
    canonical: null,
    robots: "noindex, follow",
    dadosEstruturados: false,
    conteudoInicial: `
        <h1>Minha conta — FLUI</h1>
        <p>
          Área de acesso à sua conta na FLUI, onde ficam seus projetos
          salvos e relatos. A calculadora continua livre, sem login:
          <a href="${HOST}/calcular">calcular o preço de um projeto</a>.
        </p>
      `,
  },
  {
    arquivo: "projetos/index.html",
    titulo: "Meus projetos — FLUI",
    descricao: "Projetos salvos na sua conta da FLUI.",
    canonical: null,
    robots: "noindex, follow",
    dadosEstruturados: false,
    conteudoInicial: `
        <h1>Meus projetos — FLUI</h1>
        <p>
          Seus projetos salvos na FLUI ficam aqui, depois de entrar na sua
          conta. Para uma nova estimativa, use a
          <a href="${HOST}/calcular">calculadora da FLUI</a>, sem login.
        </p>
      `,
  },
  {
    arquivo: "relatos/index.html",
    titulo: "Relatos — FLUI",
    descricao: "Relatos de projetos reais enviados pela sua conta da FLUI.",
    canonical: null,
    robots: "noindex, follow",
    dadosEstruturados: false,
    conteudoInicial: `
        <h1>Relatos — FLUI</h1>
        <p>
          Área de relatos da FLUI, acessível com a sua conta. Para estimar
          um projeto, use a
          <a href="${HOST}/calcular">calculadora da FLUI</a>, sem login.
        </p>
      `,
  },
  {
    arquivo: "404.html",
    titulo: "Página não encontrada — FLUI",
    descricao: "Esta página não existe na FLUI. Volte para a página inicial ou calcule o preço de um projeto de edição de vídeo.",
    canonical: null,
    robots: "noindex, follow",
    dadosEstruturados: false,
    conteudoInicial: `
        <h1>Página não encontrada</h1>
        <p>
          O endereço que você procurou não existe na FLUI — pode ter sido
          digitado errado ou a página mudou de lugar.
        </p>
        <p>
          Voltar para a <a href="${HOST}/">página inicial</a> ou
          <a href="${HOST}/calcular">calcular o preço de um projeto</a>.
        </p>
      `,
  },
];

// Retorna um mapa arquivo -> HTML de cada variante, a partir do
// index.html já buildado (com os assets finais referenciados).
export function gerarVariantes(htmlBuildado) {
  const variantes = new Map();
  for (const rota of ROTAS) {
    variantes.set(rota.arquivo, aplicarHead(htmlBuildado, rota));
  }
  return variantes;
}

const executadoDireto =
  process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (executadoDireto) {
  const raiz = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const distPublic = resolve(raiz, "dist/public");
  const htmlBuildado = readFileSync(resolve(distPublic, "index.html"), "utf8");
  for (const [arquivo, html] of gerarVariantes(htmlBuildado)) {
    const destino = resolve(distPublic, arquivo);
    mkdirSync(dirname(destino), { recursive: true });
    writeFileSync(destino, html);
    console.log(`gerar-rotas-seo: ${arquivo}`);
  }
}
