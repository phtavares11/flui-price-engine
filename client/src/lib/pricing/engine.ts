// FLUI Pricing Engine v2 — função pura, determinística e versionada.
// Preço = horas (Biblioteca de Esforço) × taxa do posicionamento
//         × ajuste de cliente (limitado) × (1 + urgência).
// Cada variável mexe em um lugar só; dificuldade nunca altera a taxa.

import { youtubeLongformConfig } from "./config/youtube-longform";
import { gerarExplicacao } from "./explicacao";
import type {
  ConfigCategoria,
  EstimativaInput,
  EstimativaResult,
  EtapaParams,
  LinhaBreakdown,
  Posicionamento,
} from "./types";

export const MODELO_VERSAO = "pricing-v2.0.0-beta";

const CONFIGS: Record<EstimativaInput["categoria"], ConfigCategoria> = {
  "youtube-longform": youtubeLongformConfig,
};

const OPCOES = {
  material: ["organizado", "parcial", "desorganizado"],
  volumeBruto: ["ate-3x", "3x-8x", "mais-8x", "nao-sei"],
  roteiro: ["fechado", "topicos", "sem-roteiro"],
  broll: ["nenhum", "fornecido", "editor-busca"],
  motion: ["nenhum", "simples", "elaborado"],
  audio: ["basico", "moderado", "completo"],
  cor: ["nenhuma", "simples", "look"],
  cliente: ["criador-comecando", "canal-estabelecido", "empresa-comercial"],
  extras: ["legendas", "thumbnail", "cortes-verticais"],
} as const;

function validar(input: EstimativaInput): void {
  if (!CONFIGS[input.categoria]) {
    throw new Error(`Categoria não suportada: ${String(input.categoria)}`);
  }
  const d = input.duracaoMinutos;
  if (typeof d !== "number" || !Number.isFinite(d) || d < 1 || d > 240) {
    throw new Error("A duração deve ser um número finito entre 1 e 240 minutos.");
  }
  for (const campo of [
    "material",
    "volumeBruto",
    "roteiro",
    "broll",
    "motion",
    "audio",
    "cor",
    "cliente",
  ] as const) {
    if (!(OPCOES[campo] as readonly string[]).includes(input[campo])) {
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
  if (!Array.isArray(input.extras)) {
    throw new Error("Extras deve ser uma lista.");
  }
  for (const extra of input.extras) {
    if (!(OPCOES.extras as readonly string[]).includes(extra)) {
      throw new Error(`Extra inválido: ${String(extra)}`);
    }
  }
}

const horasEtapa = (params: EtapaParams, d: number) =>
  Math.max(params.piso ?? 0, params.fixo + params.porMinuto * d);

const arredondar1 = (valor: number) => Math.round(valor * 10) / 10;

function arredondarComercial(valor: number, config: ConfigCategoria): number {
  const { limiar, passoAbaixo, passoAcima } = config.arredondamento;
  const passo = valor < limiar ? passoAbaixo : passoAcima;
  return Math.max(passo, Math.round(valor / passo) * passo);
}

const ROTULO_CLIENTE: Record<EstimativaInput["cliente"], string> = {
  "criador-comecando": "Criador começando",
  "canal-estabelecido": "Canal estabelecido +10%",
  "empresa-comercial": "Uso comercial +25%",
};

const ROTULO_EXTRA: Record<string, string> = {
  legendas: "Legendas embutidas",
  thumbnail: "Thumbnail",
  "cortes-verticais": "3 cortes verticais",
};

export function estimarPreco(input: EstimativaInput): EstimativaResult {
  validar(input);
  const config = CONFIGS[input.categoria];
  const d = input.duracaoMinutos;
  const avisos: string[] = [];

  // --- Biblioteca de Esforço (10 etapas) ---
  const organizacao =
    horasEtapa(config.organizacao.base, d) +
    (input.material === "parcial"
      ? horasEtapa(config.organizacao.parcial, d)
      : input.material === "desorganizado"
        ? horasEtapa(config.organizacao.desorganizado, d)
        : 0);

  let selecao = config.selecao.porMinuto * d * config.selecao.fatorVolume[input.volumeBruto];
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
      detalhe: input.broll === "editor-busca" ? "editor busca as imagens" : "imagens fornecidas",
    },
    {
      rotulo: "Motion",
      horas: motion,
      detalhe: input.motion === "elaborado" ? "animações e gráficos" : "títulos e lower thirds",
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
    { rotulo: "Entrega", horas: entrega, detalhe: "exportação e conferência final" },
  ];

  for (const extra of [...new Set(input.extras)]) {
    linhas.push({
      rotulo: ROTULO_EXTRA[extra],
      horas: horasEtapa(config.extras[extra], d),
      detalhe: "extra solicitado",
    });
  }

  const somaHoras = linhas.reduce((total, linha) => total + (linha.horas ?? 0), 0);
  const horasCentral = Math.max(config.pisoHorasProjeto, somaHoras);

  // --- Confiança (deduções nomeadas) ---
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
      "Vídeos acima de 60 minutos costumam ser orçados por pacote; trate esta estimativa como referência inicial.",
    );
  } else if (d > 30) {
    pontuacao -= 10;
    motivos.push("vídeo longo, acima de 30 minutos");
  }
  if (input.motion === "elaborado" || input.audio === "completo" || input.cor === "look") {
    pontuacao -= 10;
    motivos.push("etapa elaborada (motion, áudio ou cor)");
  }
  if (input.material === "desorganizado" && input.roteiro === "sem-roteiro") {
    pontuacao -= 10;
    motivos.push("material desorganizado e sem roteiro ao mesmo tempo");
  }
  pontuacao = Math.max(0, pontuacao);
  const nivel = pontuacao >= 80 ? "alta" : pontuacao >= 55 ? "media" : "baixa";
  if (nivel === "baixa") {
    avisos.push(
      "Confiança baixa nesta estimativa: um briefing mais detalhado ou orçamento manual é recomendado.",
    );
  }
  const largura = nivel === "alta" ? 0.15 : nivel === "media" ? 0.25 : 0.4;
  const horas = {
    central: arredondar1(horasCentral),
    min: arredondar1(horasCentral * (1 - largura)),
    max: arredondar1(horasCentral * (1 + largura + 0.1)),
  };

  // --- Camada de preço ---
  const multiplicadorCliente = Math.min(
    1.3,
    Math.max(0.9, config.ajusteCliente[input.cliente]),
  );

  let urgencia: EstimativaResult["urgencia"] = null;
  let adicionalUrgencia = 0;
  if (input.prazoDias !== null) {
    const confortavel =
      Math.ceil(horasCentral / config.urgencia.ritmoHorasPorDia) + 1;
    if (input.prazoDias < confortavel) {
      adicionalUrgencia = Math.min(
        config.urgencia.adicionalMaximo,
        ((confortavel - input.prazoDias) / confortavel) *
          config.urgencia.adicionalMaximo,
      );
      if (horasCentral > input.prazoDias * config.urgencia.ritmoHorasPorDia * 2) {
        avisos.push(
          "O prazo pedido pode não ser viável para esse escopo, mesmo com adicional de urgência.",
        );
      }
    }
    urgencia = {
      prazoConfortavelDias: confortavel,
      prazoPedidoDias: input.prazoDias,
      adicionalPercentual: adicionalUrgencia,
    };
  }

  const posicionamentos: Posicionamento[] = ["economia", "equilibrio", "experiencia"];
  const precos = {} as Record<Posicionamento, number>;
  for (const posicionamento of posicionamentos) {
    const bruto =
      horasCentral *
      config.taxas[posicionamento] *
      multiplicadorCliente *
      (1 + adicionalUrgencia);
    precos[posicionamento] = arredondarComercial(bruto, config);
  }
  // Invariante: a faixa nunca colapsa, mesmo após arredondar.
  if (precos.equilibrio <= precos.economia) precos.equilibrio = precos.economia + 10;
  if (precos.experiencia <= precos.equilibrio) precos.experiencia = precos.equilibrio + 10;

  const etapas = linhas
    .filter((linha) => (linha.horas ?? 0) > 0)
    .map((linha) => ({ ...linha, horas: arredondar1(linha.horas ?? 0) }));

  const parcial = {
    horas,
    etapas,
    precos,
    taxaAplicada: { ...config.taxas },
    ajusteCliente: {
      multiplicador: multiplicadorCliente,
      rotulo: ROTULO_CLIENTE[input.cliente],
    },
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
