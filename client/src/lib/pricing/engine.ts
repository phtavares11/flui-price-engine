// FLUI Pricing Engine v3 — função pura, determinística e versionada.
// Preço = esforço (horas por etapa) × taxa do posicionamento (35/55/90)
//         × prêmio de dificuldade/risco (com teto) × ajuste de cliente
//         × urgência pela carga horária (horas estimadas ÷ dias de prazo).
// A calibração mira projetos difíceis, mas viáveis; o projeto extremo é
// só teste de estresse. Sem multiplicador regional: custo de vida não é
// uma etapa de trabalho.

import { videosCurtosConfig } from "./config/videos-curtos";
import { youtubeLongformConfig } from "./config/youtube-longform";
import { gerarExplicacao } from "./explicacao";
import { calcularPrazoSugerido } from "./prazo-sugerido";
import type {
  Cliente,
  ComponenteCurto,
  ConfigCategoria,
  ConfigVideosCurtos,
  EstimativaInput,
  EstimativaResult,
  EstimativaVideosCurtosInput,
  EstimativaYoutubeInput,
  EtapaParams,
  IdentidadeVisual,
  Motion,
  MotionParams,
  Dificuldade,
  NivelCargaHoraria,
  LinhaBreakdown,
  Posicionamento,
} from "./types";

export const MODELO_VERSAO = "pricing-v3.1.0-beta";

const OPCOES_COMUNS = {
  material: ["organizado", "parcial", "desorganizado"],
  broll: ["nenhum", "fornecido", "editor-busca"],
  motion: ["nenhum", "simples", "elaborado"],
  audio: ["basico", "moderado", "completo"],
  cor: ["nenhuma", "simples", "look"],
  cliente: ["criador-comecando", "canal-estabelecido", "empresa-comercial"],
} as const;

const IDENTIDADES = [
  "pronta-organizada",
  "pronta-desorganizada",
  "criar",
] as const;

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
  if (
    input.identidadeVisual !== undefined &&
    !(IDENTIDADES as readonly string[]).includes(input.identidadeVisual)
  ) {
    throw new Error(
      `Valor inválido para identidadeVisual: ${String(input.identidadeVisual)}`
    );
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

// Etapa de motion v7. A origem é custo fixo de abertura (identidade:
// fontes, cores, referências), cobrado uma vez — nunca multiplicado por
// minuto animado nem por vídeo do pacote. As cenas custam por minuto
// animado, com reaproveitamento de elementos após os 2 primeiros minutos
// animados (cada minuto seguinte custa 65%). Identidade pronta e
// organizada só adapta (0,5h); pronta desorganizada cobra organização
// (2,5h), que pode passar de criar do zero com escopo controlado.
const REAPROVEITAMENTO_CENAS = 0.65;
const ABERTURA_PRONTA_ORGANIZADA = 0.5;
const ABERTURA_PRONTA_DESORGANIZADA = 2.5;

function aberturaMotion(
  params: MotionParams,
  identidade: IdentidadeVisual | undefined
): number {
  if (params.aberturaCriar === 0) return 0;
  if (identidade === "pronta-organizada") return ABERTURA_PRONTA_ORGANIZADA;
  if (identidade === "pronta-desorganizada")
    return ABERTURA_PRONTA_DESORGANIZADA;
  return params.aberturaCriar;
}

function cenasMotion(params: MotionParams, duracaoMinutos: number): number {
  const minutosAnimados = duracaoMinutos * params.densidade;
  const efetivos =
    Math.min(minutosAnimados, 2) +
    Math.max(minutosAnimados - 2, 0) * REAPROVEITAMENTO_CENAS;
  return (efetivos * params.minutosTrabalhoPorMinutoAnimado) / 60;
}

function detalheMotion(
  motion: Motion,
  identidade: IdentidadeVisual | undefined
): string {
  if (motion === "nenhum") return "sem motion";
  const base =
    motion === "elaborado"
      ? "animações nos pontos de retenção, decididas pelo editor"
      : "títulos e elementos simples de retenção";
  if (identidade === "pronta-organizada")
    return `${base}; identidade pronta e organizada, só adaptação`;
  if (identidade === "pronta-desorganizada")
    return `${base}; identidade existe, mas exige organização dos arquivos`;
  return `${base}; abertura da identidade cobrada uma vez`;
}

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

type FatorDificuldade = { pontos: number; motivo: string };

function fatoresDificuldade(input: EstimativaInput): FatorDificuldade[] {
  const fatores: FatorDificuldade[] = [];
  const add = (pontos: number, motivo: string) => {
    if (pontos > 0) fatores.push({ pontos, motivo });
  };
  add(
    { organizado: 0, parcial: 5, desorganizado: 12 }[input.material],
    input.material === "desorganizado"
      ? "material desorganizado"
      : "material parcialmente organizado"
  );
  add(
    { nenhum: 0, fornecido: 3, "editor-busca": 8 }[input.broll],
    input.broll === "editor-busca"
      ? "editor busca o b-roll"
      : "b-roll fornecido para selecionar e encaixar"
  );
  add(
    { nenhum: 0, simples: 4, elaborado: 12 }[input.motion],
    input.motion === "elaborado" ? "motion elaborado" : "motion simples"
  );
  add(
    { basico: 0, moderado: 4, completo: 10 }[input.audio],
    input.audio === "completo"
      ? "áudio/design sonoro completo"
      : "áudio moderado"
  );
  add(
    { nenhuma: 0, simples: 2, look: 7 }[input.cor],
    input.cor === "look" ? "look de cor elaborado" : "correção de cor"
  );
  add((input.revisoes - 1) * 3, `${input.revisoes} rodadas de revisão`);
  if (input.categoria === "youtube-longform") {
    add(
      { "ate-3x": 0, "3x-8x": 4, "mais-8x": 10, "nao-sei": 5 }[
        input.volumeBruto
      ],
      input.volumeBruto === "mais-8x"
        ? "muito material bruto para decupar"
        : "volume de material bruto"
    );
    add(
      { fechado: 0, topicos: 5, "sem-roteiro": 12 }[input.roteiro],
      input.roteiro === "sem-roteiro"
        ? "narrativa construída na edição, sem roteiro"
        : "roteiro em tópicos"
    );
    add(
      input.duracaoMinutos >= 30
        ? 8
        : input.duracaoMinutos >= 20
          ? 4
          : input.duracaoMinutos >= 15
            ? 2
            : 0,
      "duração longa do vídeo final"
    );
    add(Math.min(9, new Set(input.extras).size * 3), "extras no escopo");
  } else {
    add(
      { original: 0, adaptacao: 4, corte: 8 }[input.origem],
      input.origem === "corte"
        ? "editor encontra os melhores momentos"
        : "adaptação de conteúdo existente"
    );
    add(
      { pronto: 0, topicos: 5, editor: 12 }[input.gancho],
      input.gancho === "editor"
        ? "gancho/estrutura criados pelo editor"
        : "estrutura a partir de tópicos"
    );
    add(
      { nenhuma: 0, simples: 2, animada: 7 }[input.legenda],
      input.legenda === "animada"
        ? "legenda animada palavra a palavra"
        : "legenda simples"
    );
    add(
      input.duracaoSegundos > 90 ? 4 : input.duracaoSegundos > 60 ? 2 : 0,
      "duração média longa para vídeo curto"
    );
    add(Math.min(9, new Set(input.extras).size * 3), "extras no escopo");
  }
  return fatores;
}

function calcularDificuldade(
  input: EstimativaInput,
  config: ConfigPreco
): Dificuldade {
  const fatores = fatoresDificuldade(input).sort((a, b) => b.pontos - a.pontos);
  const indice = Math.min(
    100,
    fatores.reduce((total, fator) => total + fator.pontos, 0)
  );
  const { limiar, escala, tetoAdicional, expoente } = config.dificuldade;
  const fracao = Math.min(
    1,
    Math.max(0, (indice - limiar) / Math.max(1, escala - limiar))
  );
  const adicionalPercentual = tetoAdicional * Math.pow(fracao, expoente);
  return {
    indice,
    nivel:
      indice >= 85
        ? "extrema"
        : indice >= 60
          ? "alta"
          : indice >= 35
            ? "moderada"
            : "baixa",
    adicionalPercentual,
    motivos: fatores.slice(0, 4).map(fator => fator.motivo),
  };
}

function multiplicadorUrgencia(cargaHorasPorDia: number, config: ConfigPreco) {
  const pontos = config.urgencia.pontos;
  if (cargaHorasPorDia <= pontos[0][0]) return pontos[0][1];
  for (let i = 0; i < pontos.length - 1; i++) {
    const [cargaA, multA] = pontos[i];
    const [cargaB, multB] = pontos[i + 1];
    if (cargaHorasPorDia <= cargaB) {
      return (
        multA +
        ((multB - multA) * (cargaHorasPorDia - cargaA)) / (cargaB - cargaA)
      );
    }
  }
  return pontos[pontos.length - 1][1];
}

const nivelCarga = (cargaHorasPorDia: number): NivelCargaHoraria =>
  cargaHorasPorDia > 14
    ? "emergencia"
    : cargaHorasPorDia > 8
      ? "urgente"
      : cargaHorasPorDia > 5.5
        ? "apertada"
        : "saudavel";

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

  const dificuldade = calcularDificuldade(input, config);

  // Urgência nasce da carga: quantas horas por dia o prazo exige de uma
  // pessoa. Prazo sugerido nunca gera adicional — só mostra a carga
  // saudável correspondente.
  let urgencia: EstimativaResult["urgencia"] = null;
  let multiplicadorUrg = 1;
  let cargaHoraria: EstimativaResult["cargaHoraria"];
  if (input.prazoDias !== null) {
    const carga = horasCentral / input.prazoDias;
    multiplicadorUrg = multiplicadorUrgencia(carga, config);
    const confortavel = Math.max(
      prazoSugerido.dias,
      Math.ceil(horasCentral / 5.5),
      calculo.prazoConfortavelMinimo ?? 0
    );
    if (carga > 14) {
      avisos.push(
        `Alerta de viabilidade: pelas premissas, ${carga.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}h por dia tende a não caber para uma pessoa só sem perda de qualidade — é emergência ou equipe. É leitura de risco da estimativa, não garantia sobre a execução real.`
      );
    }
    if (
      calculo.prazoConfortavelMinimo &&
      input.prazoDias < calculo.prazoConfortavelMinimo
    ) {
      avisos.push(
        "O prazo informado comprime a cadência de entrega escolhida; as entregas deixam de ser espalhadas no período."
      );
    }
    urgencia = {
      prazoConfortavelDias: confortavel,
      prazoPedidoDias: input.prazoDias,
      adicionalPercentual: multiplicadorUrg - 1,
      cargaHorasPorDia: arredondar2(carga),
      nivelCarga: nivelCarga(carga),
      multiplicador: multiplicadorUrg,
    };
    cargaHoraria = {
      horasPorDia: arredondar2(carga),
      prazoDias: input.prazoDias,
      origemPrazo: "informado",
      nivel: nivelCarga(carga),
      adicionalPercentual: multiplicadorUrg - 1,
    };
  } else {
    const carga = horasCentral / prazoSugerido.dias;
    cargaHoraria = {
      horasPorDia: arredondar2(carga),
      prazoDias: prazoSugerido.dias,
      origemPrazo: "sugerido",
      nivel: nivelCarga(carga),
      adicionalPercentual: 0,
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
      (1 + dificuldade.adicionalPercentual) *
      multiplicadorCliente *
      multiplicadorUrg;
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
    dificuldade,
    cargaHoraria,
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

  const minutosBrutos =
    d * config.selecao.multiplicadorVolume[input.volumeBruto];
  let selecao = config.selecao.porMinutoBruto * minutosBrutos;
  if (input.material === "desorganizado") {
    selecao *= 1 + config.interacoes.selecaoMaterialDesorganizado;
  }

  const montagem = horasEtapa(config.montagem, d);
  let storytelling = config.storytelling[input.roteiro] * d;
  if (input.roteiro === "sem-roteiro" && input.volumeBruto === "mais-8x") {
    storytelling *= 1 + config.interacoes.storytellingSemRoteiroMuitoBruto;
  }

  const broll = config.broll[input.broll] * d;
  const motionParams = config.motion[input.motion];
  const motion =
    aberturaMotion(motionParams, input.identidadeVisual) +
    cenasMotion(motionParams, d);
  const audio = horasEtapa(config.audio[input.audio], d);
  const cor = horasEtapa(config.cor[input.cor], d);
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
            : `decupagem de cerca de ${Math.round(minutosBrutos)} min brutos`,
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
      detalhe: detalheMotion(input.motion, input.identidadeVisual),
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
      horas: 0, // preenchido abaixo, como fração do projeto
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

  // Revisão reverbera no projeto inteiro: custa uma fração dele por
  // rodada, com o piso antigo para o vídeo comum não desinflar.
  const subtotalSemRevisoes = linhas.reduce(
    (total, linha) => total + (linha.horas ?? 0),
    0
  );
  let revisoes = Math.max(
    horasEtapa(config.revisoes, d) * input.revisoes,
    subtotalSemRevisoes * config.revisoesFracaoProjeto * input.revisoes
  );
  if (input.motion === "elaborado" && input.audio === "completo") {
    revisoes *= 1 + config.interacoes.revisoesMotionAudioElaborados;
  }
  const linhaRevisoes = linhas.find(linha => linha.rotulo === "Revisões");
  if (linhaRevisoes) linhaRevisoes.horas = revisoes;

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

function estimarVideosCurtos(
  input: EstimativaVideosCurtosInput
): EstimativaResult {
  validarCurtos(input);
  const config = videosCurtosConfig;
  const quantidade = input.quantidadeVideos;
  const avisos: string[] = [];

  const setup =
    quantidade === 1
      ? config.setup.avulso
      : config.setup.pacoteBase +
        (quantidade > config.setup.limitePacoteGrande
          ? config.setup.pacoteGrande
          : 0);
  // Abertura de identidade uma vez no lote: motion manda; legenda animada
  // sozinha usa a abertura simples. Nunca multiplicada pela quantidade.
  const motionParams = config.motion[input.motion];
  const aberturaIdentidade =
    input.motion !== "nenhum"
      ? aberturaMotion(motionParams, input.identidadeVisual)
      : input.legenda === "animada"
        ? aberturaMotion(config.motion.simples, input.identidadeVisual)
        : 0;

  const porVideo: (LinhaBreakdown & { componente: ComponenteCurto })[] = [
    {
      rotulo: "Organização e seleção",
      componente: "montagem",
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
      componente: "montagem",
      horas:
        config.montagem.fixo +
        config.montagem.porSegundo * input.duracaoSegundos,
      detalhe: `corte e ritmo para cerca de ${input.duracaoSegundos} segundos`,
    },
    {
      rotulo: "Gancho e estrutura",
      componente: "montagem",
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
      componente: "motion",
      horas: config.legenda[input.legenda],
      detalhe:
        input.legenda === "animada"
          ? "legenda animada palavra a palavra"
          : "legenda simples revisada",
    },
    {
      rotulo: "Motion",
      componente: "motion",
      horas: cenasMotion(motionParams, input.duracaoSegundos / 60),
      detalhe: detalheMotion(input.motion, input.identidadeVisual),
    },
    {
      rotulo: "B-roll",
      componente: "montagem",
      horas: config.broll[input.broll],
      detalhe:
        input.broll === "editor-busca"
          ? "editor busca as imagens"
          : "imagens fornecidas",
    },
    {
      rotulo: "Áudio",
      componente: "audio",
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
      componente: "montagem",
      horas: config.cor[input.cor],
      detalhe: input.cor === "look" ? "look elaborado" : "correção de cor",
    },
    {
      rotulo: "Revisões",
      componente: "revisao-exportacao",
      horas: 0, // preenchido abaixo, como fração do subtotal por vídeo
      detalhe: `${input.revisoes} rodada(s) por vídeo`,
    },
    {
      rotulo: "Entrega e conferência",
      componente: "revisao-exportacao",
      horas: config.entregaPorVideo,
      detalhe: "exportação, conferência e envio",
    },
  ];

  const subtotalPorVideoSemRevisoes = porVideo.reduce(
    (total, linha) => total + (linha.horas ?? 0),
    0
  );
  const linhaRevisoesCurto = porVideo.find(
    linha => linha.rotulo === "Revisões"
  );
  if (linhaRevisoesCurto) {
    linhaRevisoesCurto.horas = Math.max(
      config.revisaoPorRodada * input.revisoes,
      subtotalPorVideoSemRevisoes * config.revisaoFracaoProjeto * input.revisoes
    );
  }

  const linhas: LinhaBreakdown[] = [
    {
      rotulo: quantidade === 1 ? "Setup do projeto" : "Setup do lote",
      horas: setup,
      detalhe:
        quantidade === 1
          ? "briefing e organização inicial"
          : "briefing, template e organização do lote",
    },
    ...(aberturaIdentidade > 0
      ? [
          {
            rotulo: "Abertura de identidade",
            horas: aberturaIdentidade,
            detalhe:
              quantidade > 1
                ? "identidade criada/adaptada uma vez para o lote inteiro"
                : "identidade criada/adaptada uma vez",
          },
        ]
      : []),
    ...porVideo.map(linha => {
      // Reaproveitamento por componente a partir do segundo vídeo: o
      // primeiro custa cheio; os seguintes, o fator do componente.
      const fator =
        config.reaproveitamento[input.repeticao][linha.componente];
      const multiplicador = 1 + Math.max(quantidade - 1, 0) * fator;
      const { componente: _componente, ...resto } = linha;
      return {
        ...resto,
        horas: (linha.horas ?? 0) * multiplicador,
        detalhe:
          quantidade > 1
            ? `${linha.detalhe}; total do lote com reaproveitamento por componente`
            : linha.detalhe,
      };
    }),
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
          (1 +
            Math.max(quantidade - 1, 0) *
              config.reaproveitamento[input.repeticao][params.componente]),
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
  if (quantidade > 1 && input.repeticao !== "unico") {
    avisos.push(
      input.repeticao === "template"
        ? "O template reaproveita motion e formato dos vídeos seguintes, mas áudio, revisão e exportação continuam custando por vídeo; por isso o lote não é simplesmente a quantidade vezes um avulso, nem um desconto global."
        : "A série reaproveita identidade e motion dos primeiros vídeos; montagem reaproveita em parte, e áudio, revisão e exportação seguem por vídeo."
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
