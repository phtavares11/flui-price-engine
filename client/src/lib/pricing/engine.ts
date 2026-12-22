// FLUI Pricing Engine v2 — função pura, determinística e versionada.
// Preço = horas (Biblioteca de Esforço) × taxa do posicionamento
//         × ajuste de cliente (limitado) × (1 + urgência).
// Cada variável mexe em um lugar só; dificuldade nunca altera a taxa.
// Sem multiplicador regional: custo de vida não é uma etapa de trabalho.

import { videosCurtosConfig } from "./config/videos-curtos";
import { youtubeLongformConfig } from "./config/youtube-longform";
import { gerarExplicacao } from "./explicacao";
import { calcularPrazoSugerido } from "./prazo-sugerido";
import type {
  Cliente,
  ConfigCategoria,
  ConfigVideosCurtos,
  EstimativaInput,
  EstimativaResult,
  EstimativaVideosCurtosInput,
  EstimativaYoutubeInput,
  EtapaParams,
  LinhaBreakdown,
  Posicionamento,
} from "./types";

export const MODELO_VERSAO = "pricing-v2.0.0-beta";

const OPCOES_COMUNS = {
  material: ["organizado", "parcial", "desorganizado"],
  broll: ["nenhum", "fornecido", "editor-busca"],
  motion: ["nenhum", "simples", "elaborado"],
  audio: ["basico", "moderado", "completo"],
  cor: ["nenhuma", "simples", "look"],
  cliente: ["criador-comecando", "canal-estabelecido", "empresa-comercial"],
} as const;

const OPCOES_YOUTUBE = {
  volumeBruto: ["ate-3x", "3x-8x", "mais-8x", "nao-sei"],
  roteiro: ["fechado", "topicos", "sem-roteiro"],
  extras: ["legendas", "thumbnail", "cortes-verticais"],
} as const;

const OPCOES_CURTOS = {
  origem: ["original", "corte", "adaptacao"],
  gancho: ["pronto", "topicos", "editor"],
  repeticao: ["unico", "serie", "template"],
  legenda: ["nenhuma", "simples", "animada"],
  cadenciaEntrega: ["tudo-junto", "semanal", "ao-longo-do-mes"],
  extras: [
    "capa-personalizada",
    "roteiros-completos",
    "versoes-adicionais",
    "arquivos-editaveis",
  ],
} as const;

function validarComum(input: EstimativaInput): void {
  for (const campo of Object.keys(
    OPCOES_COMUNS
  ) as (keyof typeof OPCOES_COMUNS)[]) {
    if (!(OPCOES_COMUNS[campo] as readonly string[]).includes(input[campo])) {
      throw new Error(`Valor inválido para ${campo}: ${String(input[campo])}`);
    }
  }
  if (![1, 2, 3].includes(input.revisoes)) {
    throw new Error("O número de revisões deve ser 1, 2 ou 3.");
  }
  if (
    input.prazoDias !== null &&
    (typeof input.prazoDias !== "number" ||
      !Number.isFinite(input.prazoDias) ||
      input.prazoDias < 1)
  ) {
    throw new Error("O prazo deve ser de pelo menos 1 dia, ou sem pressa.");
  }
  if (!Array.isArray(input.extras))
    throw new Error("Extras deve ser uma lista.");
}

function validarYoutube(input: EstimativaYoutubeInput): void {
  validarComum(input);
  const d = input.duracaoMinutos;
  if (typeof d !== "number" || !Number.isFinite(d) || d < 1 || d > 240) {
    throw new Error(
      "A duração deve ser um número finito entre 1 e 240 minutos."
    );
  }
  for (const campo of ["volumeBruto", "roteiro"] as const) {
    if (!(OPCOES_YOUTUBE[campo] as readonly string[]).includes(input[campo])) {
      throw new Error(`Valor inválido para ${campo}: ${String(input[campo])}`);
    }
  }
  for (const extra of input.extras) {
    if (!(OPCOES_YOUTUBE.extras as readonly string[]).includes(extra)) {
      throw new Error(`Extra inválido: ${String(extra)}`);
    }
  }
}

function validarCurtos(input: EstimativaVideosCurtosInput): void {
  validarComum(input);
  if (
    !Number.isInteger(input.quantidadeVideos) ||
    input.quantidadeVideos < 1 ||
    input.quantidadeVideos > 60
  ) {
    throw new Error(
      "A quantidade deve ser um número inteiro entre 1 e 60 vídeos."
    );
  }
  if (
    typeof input.duracaoSegundos !== "number" ||
    !Number.isFinite(input.duracaoSegundos) ||
    input.duracaoSegundos < 5 ||
    input.duracaoSegundos > 180
  ) {
    throw new Error("A duração média deve ficar entre 5 e 180 segundos.");
  }
  for (const campo of [
    "origem",
    "gancho",
    "repeticao",
    "legenda",
    "cadenciaEntrega",
  ] as const) {
    if (!(OPCOES_CURTOS[campo] as readonly string[]).includes(input[campo])) {
      throw new Error(`Valor inválido para ${campo}: ${String(input[campo])}`);
    }
  }
  for (const extra of input.extras) {
    if (!(OPCOES_CURTOS.extras as readonly string[]).includes(extra)) {
      throw new Error(`Extra inválido: ${String(extra)}`);
    }
  }
}

const horasEtapa = (params: EtapaParams, d: number) =>
  Math.max(params.piso ?? 0, params.fixo + params.porMinuto * d);

const arredondar1 = (valor: number) => Math.round(valor * 10) / 10;
const arredondar2 = (valor: number) => Math.round(valor * 100) / 100;

type ConfigPreco = ConfigCategoria | ConfigVideosCurtos;

function arredondarComercial(valor: number, config: ConfigPreco): number {
  const { limiar, passoAbaixo, passoAcima } = config.arredondamento;
  const passo = valor < limiar ? passoAbaixo : passoAcima;
  return Math.max(passo, Math.round(valor / passo) * passo);
}

const ROTULO_CLIENTE: Record<Cliente, string> = {
  "criador-comecando": "Criador começando",
  "canal-estabelecido": "Canal ou marca estabelecida +10%",
  "empresa-comercial": "Uso comercial +25%",
};

type CalculoBase = {
  config: ConfigPreco;
  linhas: LinhaBreakdown[];
  horasCentral: number;
  pontuacao: number;
  motivos: string[];
  avisos: string[];
  quantidadeVideos?: number;
  prazoConfortavelMinimo?: number;
};

function finalizar(
  input: EstimativaInput,
  calculo: CalculoBase
): EstimativaResult {
  const { config, linhas, horasCentral, motivos, avisos } = calculo;
  const pontuacao = Math.max(0, calculo.pontuacao);
  const nivel = pontuacao >= 80 ? "alta" : pontuacao >= 55 ? "media" : "baixa";
  if (nivel === "baixa") {
    avisos.push(
      "Confiança baixa nesta estimativa: um briefing mais detalhado ou orçamento manual é recomendado."
    );
  }
  const largura = nivel === "alta" ? 0.15 : nivel === "media" ? 0.25 : 0.4;
  const horas = {
    central: arredondar1(horasCentral),
    min: arredondar1(horasCentral * (1 - largura)),
    max: arredondar1(horasCentral * (1 + largura + 0.1)),
  };

  const multiplicadorCliente = Math.min(
    1.3,
    Math.max(0.9, config.ajusteCliente[input.cliente])
  );

  const prazoSugerido = calcularPrazoSugerido(
    input,
    horasCentral,
    calculo.prazoConfortavelMinimo
  );

  let urgencia: EstimativaResult["urgencia"] = null;
  let adicionalUrgencia = 0;
  if (input.prazoDias !== null) {
    const confortavel = Math.max(
      Math.ceil(horasCentral / config.urgencia.ritmoHorasPorDia) + 1,
      calculo.prazoConfortavelMinimo ?? 0
    );
    if (input.prazoDias < confortavel) {
      adicionalUrgencia = Math.min(
        config.urgencia.adicionalMaximo,
        ((confortavel - input.prazoDias) / confortavel) *
          config.urgencia.adicionalMaximo
      );
      if (
        horasCentral >
        input.prazoDias * config.urgencia.ritmoHorasPorDia * 2
      ) {
        avisos.push(
          "O prazo pedido pode não ser viável para esse escopo, mesmo com adicional de urgência."
        );
      }
    }
    urgencia = {
      prazoConfortavelDias: confortavel,
      prazoPedidoDias: input.prazoDias,
      adicionalPercentual: adicionalUrgencia,
    };
  }

  const posicionamentos: Posicionamento[] = [
    "economia",
    "equilibrio",
    "experiencia",
  ];
  const precos = {} as Record<Posicionamento, number>;
  for (const posicionamento of posicionamentos) {
    const bruto =
      horasCentral *
      config.taxas[posicionamento] *
      multiplicadorCliente *
      (1 + adicionalUrgencia);
    precos[posicionamento] = arredondarComercial(bruto, config);
  }
  if (precos.equilibrio <= precos.economia)
    precos.equilibrio = precos.economia + 10;
  if (precos.experiencia <= precos.equilibrio)
    precos.experiencia = precos.equilibrio + 10;

  const quantidade = calculo.quantidadeVideos;
  const precosPorVideo = quantidade
    ? (Object.fromEntries(
        posicionamentos.map(posicionamento => [
          posicionamento,
          Math.round(precos[posicionamento] / quantidade),
        ])
      ) as Record<Posicionamento, number>)
    : undefined;

  const etapas = linhas
    .filter(linha => (linha.horas ?? 0) > 0.004)
    .map(linha => ({ ...linha, horas: arredondar2(linha.horas ?? 0) }));

  const parcial = {
    categoria: input.categoria,
    quantidadeVideos: quantidade,
    precosPorVideo,
    horasPorVideo: quantidade
      ? arredondar2(horasCentral / quantidade)
      : undefined,
    horas,
    etapas,
    precos,
    taxaAplicada: { ...config.taxas },
    ajusteCliente: {
      multiplicador: multiplicadorCliente,
      rotulo: ROTULO_CLIENTE[input.cliente],
    },
    prazoSugerido,
    urgencia,
  };

  return {
    modeloVersao: MODELO_VERSAO,
    configVersao: config.versao,
    ...parcial,
    confianca: { pontuacao, nivel, motivos },
    explicacao: gerarExplicacao(input, parcial),
    avisos,
  };
}

function estimarYoutube(input: EstimativaYoutubeInput): EstimativaResult {
  validarYoutube(input);
  const config = youtubeLongformConfig;
  const d = input.duracaoMinutos;
  const avisos: string[] = [];

  const organizacao =
    horasEtapa(config.organizacao.base, d) +
    (input.material === "parcial"
      ? horasEtapa(config.organizacao.parcial, d)
      : input.material === "desorganizado"
        ? horasEtapa(config.organizacao.desorganizado, d)
        : 0);

  let selecao =
    config.selecao.porMinuto *
    d *
    config.selecao.fatorVolume[input.volumeBruto];
  if (input.material === "desorganizado") {
    selecao *= 1 + config.interacoes.selecaoMaterialDesorganizado;
  }

  const montagem = horasEtapa(config.montagem, d);
  let storytelling = config.storytelling[input.roteiro] * d;
  if (input.roteiro === "sem-roteiro" && input.volumeBruto === "mais-8x") {
    storytelling *= 1 + config.interacoes.storytellingSemRoteiroMuitoBruto;
  }

  const broll = config.broll[input.broll] * d;
  const motion = horasEtapa(config.motion[input.motion], d);
  const audio = horasEtapa(config.audio[input.audio], d);
  const cor = horasEtapa(config.cor[input.cor], d);
  let revisoes = horasEtapa(config.revisoes, d) * input.revisoes;
  if (input.motion === "elaborado" && input.audio === "completo") {
    revisoes *= 1 + config.interacoes.revisoesMotionAudioElaborados;
  }
  const entrega = horasEtapa(config.entrega, d);

  const linhas: LinhaBreakdown[] = [
    {
      rotulo: "Organização",
      horas: organizacao,
      detalhe:
        input.material === "organizado"
          ? "material organizado"
          : input.material === "parcial"
            ? "material parcialmente organizado"
            : "material desorganizado",
    },
    {
      rotulo: "Seleção",
      horas: selecao,
      detalhe:
        input.volumeBruto === "ate-3x"
          ? "pouco material bruto"
          : input.volumeBruto === "mais-8x"
            ? "muito material bruto para decupar"
            : "decupagem do material bruto",
    },
    { rotulo: "Montagem", horas: montagem, detalhe: "corte principal e ritmo" },
    {
      rotulo: "Storytelling",
      horas: storytelling,
      detalhe:
        input.roteiro === "fechado"
          ? "roteiro fechado"
          : input.roteiro === "topicos"
            ? "roteiro em tópicos"
            : "narrativa construída na edição",
    },
    {
      rotulo: "B-roll",
      horas: broll,
      detalhe:
        input.broll === "editor-busca"
          ? "editor busca as imagens"
          : "imagens fornecidas",
    },
    {
      rotulo: "Motion",
      horas: motion,
      detalhe:
        input.motion === "elaborado"
          ? "animações e gráficos"
          : "títulos e lower thirds",
    },
    {
      rotulo: "Áudio",
      horas: audio,
      detalhe:
        input.audio === "completo"
          ? "design sonoro completo"
          : input.audio === "moderado"
            ? "trilha e efeitos"
            : "limpeza e volume",
    },
    {
      rotulo: "Cor",
      horas: cor,
      detalhe: input.cor === "look" ? "look elaborado" : "correção de cor",
    },
    {
      rotulo: "Revisões",
      horas: revisoes,
      detalhe: `${input.revisoes} rodada(s) inclusa(s)`,
    },
    {
      rotulo: "Entrega",
      horas: entrega,
      detalhe: "exportação e conferência final",
    },
  ];

  const rotuloExtra: Record<string, string> = {
    legendas: "Legendas embutidas",
    thumbnail: "Thumbnail",
    "cortes-verticais": "3 cortes verticais",
  };
  for (const extra of [...new Set(input.extras)]) {
    linhas.push({
      rotulo: rotuloExtra[extra],
      horas: horasEtapa(config.extras[extra], d),
      detalhe: "extra solicitado",
    });
  }

  const somaHoras = linhas.reduce(
    (total, linha) => total + (linha.horas ?? 0),
    0
  );
  const horasCentral = Math.max(config.pisoHorasProjeto, somaHoras);

  let pontuacao = 100;
  const motivos: string[] = [];
  if (input.volumeBruto === "nao-sei") {
    pontuacao -= 15;
    motivos.push("volume de material bruto não informado");
  }
  if (d > 60) {
    pontuacao -= 20;
    motivos.push("vídeo muito longo, acima de 60 minutos");
    avisos.push(
      "Vídeos acima de 60 minutos costumam ser orçados por pacote; trate esta estimativa como referência inicial."
    );
  } else if (d > 30) {
    pontuacao -= 10;
    motivos.push("vídeo longo, acima de 30 minutos");
  }
  if (
    input.motion === "elaborado" ||
    input.audio === "completo" ||
    input.cor === "look"
  ) {
    pontuacao -= 10;
    motivos.push("etapa elaborada (motion, áudio ou cor)");
  }
  if (input.material === "desorganizado" && input.roteiro === "sem-roteiro") {
    pontuacao -= 10;
    motivos.push("material desorganizado e sem roteiro ao mesmo tempo");
  }

  return finalizar(input, {
    config,
    linhas,
    horasCentral,
    pontuacao,
    motivos,
    avisos,
  });
}

function fatorMedioEficiencia(input: EstimativaVideosCurtosInput): number {
  const fatores = videosCurtosConfig.eficiencia[input.repeticao];
  const limites = [1, 4, 12, 60];
  let anterior = 0;
  let ponderado = 0;
  limites.forEach((limite, indice) => {
    const quantidadeNaFaixa = Math.max(
      0,
      Math.min(input.quantidadeVideos, limite) - anterior
    );
    ponderado += quantidadeNaFaixa * fatores[indice];
    anterior = limite;
  });
  return ponderado / input.quantidadeVideos;
}

function estimarVideosCurtos(
  input: EstimativaVideosCurtosInput
): EstimativaResult {
  validarCurtos(input);
  const config = videosCurtosConfig;
  const quantidade = input.quantidadeVideos;
  const eficiencia = fatorMedioEficiencia(input);
  const avisos: string[] = [];

  const itensIdentidade =
    Number(input.legenda === "animada") + Number(input.motion === "elaborado");
  const setup =
    quantidade === 1
      ? config.setup.avulso + itensIdentidade * config.setup.identidadePorItem
      : config.setup.pacoteBase +
        (itensIdentidade > 0 ? config.setup.pacoteIdentidade : 0) +
        (quantidade > config.setup.limitePacoteGrande
          ? config.setup.pacoteGrande
          : 0);

  const porVideo: LinhaBreakdown[] = [
    {
      rotulo: "Organização e seleção",
      horas:
        config.organizacaoSelecao[input.origem] +
        config.materialAdicional[input.material],
      detalhe:
        input.origem === "corte"
          ? "encontrar e separar os melhores momentos"
          : input.origem === "adaptacao"
            ? "adaptar conteúdo existente ao formato curto"
            : "material gravado para vídeo curto",
    },
    {
      rotulo: "Montagem e ritmo",
      horas:
        config.montagem.fixo +
        config.montagem.porSegundo * input.duracaoSegundos,
      detalhe: `corte e ritmo para cerca de ${input.duracaoSegundos} segundos`,
    },
    {
      rotulo: "Gancho e estrutura",
      horas: config.gancho[input.gancho],
      detalhe:
        input.gancho === "editor"
          ? "editor encontra ou cria o gancho"
          : input.gancho === "topicos"
            ? "editor estrutura a partir de tópicos"
            : "gancho ou roteiro pronto",
    },
    {
      rotulo: "Legenda",
      horas: config.legenda[input.legenda],
      detalhe:
        input.legenda === "animada"
          ? "legenda animada palavra a palavra"
          : "legenda simples revisada",
    },
    {
      rotulo: "Motion",
      horas: config.motion[input.motion],
      detalhe:
        input.motion === "elaborado"
          ? "elementos e animações elaboradas"
          : "elementos simples de retenção",
    },
    {
      rotulo: "B-roll",
      horas: config.broll[input.broll],
      detalhe:
        input.broll === "editor-busca"
          ? "editor busca as imagens"
          : "imagens fornecidas",
    },
    {
      rotulo: "Áudio",
      horas: config.audio[input.audio],
      detalhe:
        input.audio === "completo"
          ? "design sonoro completo"
          : input.audio === "moderado"
            ? "trilha e efeitos"
            : "limpeza e volume",
    },
    {
      rotulo: "Cor",
      horas: config.cor[input.cor],
      detalhe: input.cor === "look" ? "look elaborado" : "correção de cor",
    },
    {
      rotulo: "Revisões",
      horas: config.revisaoPorRodada * input.revisoes,
      detalhe: `${input.revisoes} rodada(s) por vídeo`,
    },
    {
      rotulo: "Entrega e conferência",
      horas: config.entregaPorVideo,
      detalhe: "exportação, conferência e envio",
    },
  ];

  const linhas: LinhaBreakdown[] = [
    {
      rotulo: quantidade === 1 ? "Setup do projeto" : "Setup do lote",
      horas: setup,
      detalhe:
        quantidade === 1
          ? "briefing e organização inicial"
          : "briefing, template e organização do lote",
    },
    ...porVideo.map(linha => ({
      ...linha,
      horas: (linha.horas ?? 0) * quantidade * eficiencia,
      detalhe:
        quantidade > 1
          ? `${linha.detalhe}; total do lote com eficiência de repetição`
          : linha.detalhe,
    })),
  ];

  const rotuloExtra: Record<string, string> = {
    "capa-personalizada": "Capa personalizada",
    "roteiros-completos": "Roteiros completos",
    "versoes-adicionais": "Versões adicionais",
    "arquivos-editaveis": "Arquivos editáveis",
  };
  for (const extra of [...new Set(input.extras)]) {
    const params = config.extras[extra];
    linhas.push({
      rotulo: rotuloExtra[extra],
      horas:
        params.horasFixas +
        params.horasPorVideo *
          quantidade *
          (params.usaEficiencia ? eficiencia : 1),
      detalhe: "extra solicitado",
    });
  }

  const somaHoras = linhas.reduce(
    (total, linha) => total + (linha.horas ?? 0),
    0
  );
  const horasCentral = Math.max(config.pisoHorasProjeto, somaHoras);

  let pontuacao = 100;
  const motivos: string[] = [];
  if (input.material === "desorganizado") {
    pontuacao -= 10;
    motivos.push("material desorganizado");
  }
  if (input.gancho === "editor" && input.origem === "corte") {
    pontuacao -= 10;
    motivos.push("editor precisa encontrar os momentos e os ganchos");
  }
  if (
    input.motion === "elaborado" ||
    input.audio === "completo" ||
    input.cor === "look"
  ) {
    pontuacao -= 10;
    motivos.push("etapa elaborada (motion, áudio ou cor)");
  }
  if (quantidade >= 20 && input.repeticao === "unico") {
    pontuacao -= 10;
    motivos.push("lote grande sem série ou template definido");
  }
  if (input.duracaoSegundos > 90) {
    pontuacao -= 10;
    motivos.push("duração média acima de 90 segundos");
  }
  if (quantidade > 1 && eficiencia < 1) {
    avisos.push(
      input.repeticao === "template"
        ? "O template reduz o trabalho dos vídeos seguintes; por isso o lote não custa simplesmente a quantidade vezes um vídeo avulso."
        : "A série reaproveita identidade e decisões dos primeiros vídeos, reduzindo parte do trabalho repetido."
    );
  }

  // Cadência não cria desconto: ela só define um prazo confortável mínimo
  // para o lote não ser tratado como se tudo precisasse sair de uma vez.
  const prazoConfortavelMinimo =
    input.cadenciaEntrega === "ao-longo-do-mes"
      ? 30
      : input.cadenciaEntrega === "semanal"
        ? Math.ceil(quantidade / 4) * 7
        : undefined;

  return finalizar(input, {
    config,
    linhas,
    horasCentral,
    pontuacao,
    motivos,
    avisos,
    quantidadeVideos: quantidade,
    prazoConfortavelMinimo,
  });
}

export function estimarPreco(input: EstimativaInput): EstimativaResult {
  if (input.categoria === "youtube-longform") return estimarYoutube(input);
  if (input.categoria === "videos-curtos") return estimarVideosCurtos(input);
  throw new Error(
    `Categoria não suportada: ${String((input as { categoria?: unknown }).categoria)}`
  );
}
