// FLUI — Editorial de Precisão: adapter isolado do motor de preço.
// v1.2 — recalibração provisória baseada no arquivo enviado pelo usuário.
// Esta versão corrige a ordenação LOW/TYPICAL/HIGH sem tratar os valores como
// fechamento matemático definitivo; Institucional e Autoral ainda precisam de
// validação com dados independentes de projetos reais.

export type Categoria = "institucional" | "youtube" | "autoral";
export type Audio = "basico" | "moderado" | "completo";
export type Motion = "nenhum" | "simples" | "elaborado";
export type Material = "organizado" | "parcial" | "desorganizado";

export interface OrcamentoInput {
  categoria: Categoria;
  duracaoMinutos: number;
  audio: Audio;
  motion: Motion;
  material: Material;
  prazoDiasPedido: number | undefined;
}

export interface OrcamentoUrgencia {
  prazoConfortavelDias: number;
  prazoPedidoDias: number;
  adicionalAplicado: string;
}

export interface OrcamentoResult {
  horas: {
    min: number;
    max: number;
    central: number;
  };
  complexidade: number;
  taxaTypical: number;
  preco: {
    low: number;
    typical: number;
    high: number;
  };
  urgencia: OrcamentoUrgencia | null;
  aviso: string;
}

const TAXAS = {
  iniciante: 40,
  profissional: 140,
};

// Recalibração provisória baseada em preço real informado pelo usuário.
// Institucional foi ajustada por proporção e ainda requer validação independente.
const CATEGORIA_HORAS_POR_MIN: Record<Categoria, [number, number]> = {
  institucional: [0.15, 0.25],
  youtube: [0.2, 0.35],
  autoral: [5, 10],
};

const AUDIO_HORAS: Record<Audio, [number, number]> = {
  basico: [0, 2],
  moderado: [4, 4],
  completo: [6, 15],
};

const MOTION_HORAS: Record<Motion, [number, number]> = {
  nenhum: [0, 0],
  simples: [2, 4],
  elaborado: [5, 8],
};

const MATERIAL_MULTIPLICADOR: Record<Material, number> = {
  organizado: 1.0,
  parcial: 1.2,
  desorganizado: 1.4,
};

const PESO_COMPLEXIDADE = {
  categoria: { institucional: 0, youtube: 0.5, autoral: 1 },
  audio: { basico: 0, moderado: 0.5, completo: 1 },
  motion: { nenhum: 0, simples: 0.5, elaborado: 1 },
  material: { organizado: 0, parcial: 0.5, desorganizado: 1 },
} as const;

const RITMO_HORAS_POR_DIA = 5;
const URGENCIA_ADICIONAL_MAXIMO = 0.5;
const FATOR_INICIANTE = 1.3;

export function calcularOrcamento(input: OrcamentoInput): OrcamentoResult {
  const { categoria, duracaoMinutos, audio, motion, material, prazoDiasPedido } = input;

  if (!CATEGORIA_HORAS_POR_MIN[categoria]) throw new Error(`Categoria inválida: ${categoria}`);
  if (!AUDIO_HORAS[audio]) throw new Error(`Áudio inválido: ${audio}`);
  if (!MOTION_HORAS[motion]) throw new Error(`Motion inválido: ${motion}`);
  if (!MATERIAL_MULTIPLICADOR[material]) throw new Error(`Material inválido: ${material}`);
  if (!duracaoMinutos || duracaoMinutos <= 0) throw new Error("Duração inválida");

  const [baseMin, baseMax] = CATEGORIA_HORAS_POR_MIN[categoria];
  let horasMin = duracaoMinutos * baseMin;
  let horasMax = duracaoMinutos * baseMax;

  const [audioMin, audioMax] = AUDIO_HORAS[audio];
  const [motionMin, motionMax] = MOTION_HORAS[motion];
  horasMin += audioMin + motionMin;
  horasMax += audioMax + motionMax;

  const multMaterial = MATERIAL_MULTIPLICADOR[material];
  horasMin *= multMaterial;
  horasMax *= multMaterial;

  const horasCentral = (horasMin + horasMax) / 2;

  const complexidade =
    (PESO_COMPLEXIDADE.categoria[categoria] +
      PESO_COMPLEXIDADE.audio[audio] +
      PESO_COMPLEXIDADE.motion[motion] +
      PESO_COMPLEXIDADE.material[material]) /
    4;

  const taxaTypical = TAXAS.iniciante + complexidade * (TAXAS.profissional - TAXAS.iniciante);

  // O fator interpola de 1.3 em complexidade 0 até 1.0 em complexidade 1.
  // Assim a faixa preserva LOW <= TYPICAL <= HIGH em cenários válidos.
  const fatorHorasTypical = FATOR_INICIANTE + complexidade * (1 - FATOR_INICIANTE);

  const precoLow = horasCentral * FATOR_INICIANTE * TAXAS.iniciante;
  let precoTypical = horasCentral * fatorHorasTypical * taxaTypical;
  let precoHigh = horasCentral * TAXAS.profissional;
  let precoLowFinal = precoLow;

  let urgenciaInfo: OrcamentoUrgencia | null = null;
  if (prazoDiasPedido != null) {
    const prazoConfortavelDias = horasCentral / RITMO_HORAS_POR_DIA;
    let adicional = 0;

    if (prazoDiasPedido < prazoConfortavelDias) {
      const compressao = (prazoConfortavelDias - prazoDiasPedido) / prazoConfortavelDias;
      const compressaoLimitada = Math.min(Math.max(compressao, 0), 1);
      adicional = compressaoLimitada * URGENCIA_ADICIONAL_MAXIMO;
    }

    precoLowFinal *= 1 + adicional;
    precoTypical *= 1 + adicional;
    precoHigh *= 1 + adicional;

    urgenciaInfo = {
      prazoConfortavelDias: Number(prazoConfortavelDias.toFixed(1)),
      prazoPedidoDias: prazoDiasPedido,
      adicionalAplicado: Number((adicional * 100).toFixed(1)) + "%",
    };
  }

  return {
    horas: {
      min: Number(horasMin.toFixed(1)),
      max: Number(horasMax.toFixed(1)),
      central: Number(horasCentral.toFixed(1)),
    },
    complexidade: Number(complexidade.toFixed(2)),
    taxaTypical: Number(taxaTypical.toFixed(2)),
    preco: {
      low: Math.round(precoLowFinal),
      typical: Math.round(precoTypical),
      high: Math.round(precoHigh),
    },
    urgencia: urgenciaInfo,
    aviso: "Estimativa orientativa baseada em relatos reais de profissionais, não um preço fixo de mercado.",
  };
}

// Institucional e autoral continuam provisórias: a primeira foi ajustada por
// proporção e a segunda permanece baseada em um caso pessoal atípico. Validar
// ambas com uma amostra de projetos reais antes de considerar o motor final.
