// Gera variantes estáticas do index.html por rota conhecida, cada uma com
// seu próprio <head> (title/description/canonical/OG/Twitter/robots), para
// buscadores e IAs sem JavaScript enxergarem metadados corretos por página.
// Roda pós-build (ver script "build" no package.json) sobre dist/public.
// A home continua sendo o index.html original; as demais rotas viram
// <rota>/index.html e o 404 vira 404.html (a Vercel serve com status 404).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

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
  if (!rota.dadosEstruturados) {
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

const ROTAS = [
  {
    arquivo: "calcular/index.html",
    titulo: "Calcular preço de edição de vídeo — FLUI",
    descricao:
      "Calcule quanto custa editar um vídeo para YouTube ou vídeos curtos para Reels, Shorts e TikTok. Estimativa transparente por horas, dificuldade e prazo, sem precisar de login.",
    canonical: `${HOST}/calcular`,
    robots: "index, follow",
    dadosEstruturados: true,
    tituloInicial: "Calcular preço de edição de vídeo",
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
