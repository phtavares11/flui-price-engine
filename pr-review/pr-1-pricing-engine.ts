// FLUI — Editorial de Precisão: adapter isolado do motor de preço.
// v1.1 — recalibrado com faixas de preço reais fornecidas pelo usuário.
// Mudanças desta versão (documentadas para rastreabilidade):
//   1. CATEGORIA_HORAS_POR_MIN de "institucional" e "youtube" foi reduzida
//      drasticamente — a versão anterior nunca tinha sido validada contra
//      preço real de mercado, só contra raciocínio interno.
//   2. "autoral" foi mantida como estava (calibrada com dados reais do
//      canal pessoal do usuário), mas ainda é a categoria menos validada
//      de todas — pode precisar de revisão futura (ver nota no final).
//   3. Adicionado FATOR_INICIANTE: editor iniciante não é só mais barato
//      por hora, ele também demora mais para o mesmo resultado. Sem esse
//      fator, o LOW ficava artificialmente baixo demais.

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

// RECALIBRADO — institucional e youtube reduzidos ~10-15x em relação à
// versão anterior. autoral mantida (única com dado real de calibração).
const CATEGORIA_HORAS_POR_MIN: Record<Categoria, [number, number]> = {
  institucional: [0.15, 0.25],
  youtube: [0.2, 0.35],
  autoral: [5, 10], // ainda a menos validada — ver nota no fim do arquivo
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

// NOVO — iniciante leva ~30% mais tempo que intermediário/profissional
// para o mesmo resultado. Só afeta o cálculo do LOW.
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

  // LOW agora usa horas × fator de lentidão do iniciante
  let precoLow = horasCentral * FATOR_INICIANTE * TAXAS.iniciante;
  let precoTypical = horasCentral * taxaTypical;
  let precoHigh = horasCentral * TAXAS.profissional;

  let urgenciaInfo: OrcamentoUrgencia | null = null;
  if (prazoDiasPedido != null) {
    const prazoConfortavelDias = horasCentral / RITMO_HORAS_POR_DIA;
    let adicional = 0;

    if (prazoDiasPedido < prazoConfortavelDias) {
      const compressao = (prazoConfortavelDias - prazoDiasPedido) / prazoConfortavelDias;
      const compressaoLimitada = Math.min(Math.max(compressao, 0), 1);
      adicional = compressaoLimitada * URGENCIA_ADICIONAL_MAXIMO;
    }

    precoLow *= 1 + adicional;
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
      low: Math.round(precoLow),
      typical: Math.round(precoTypical),
      high: Math.round(precoHigh),
    },
    urgencia: urgenciaInfo,
    aviso: "Estimativa orientativa baseada em relatos reais de profissionais, não um preço fixo de mercado.",
  };
}

// NOTA — categoria "autoral" ainda não foi validada contra preço real de
// mercado, só contra a experiência pessoal do usuário com seu próprio
// canal (que tem características bem específicas: roteiro autoral,
// geração de conteúdo com IA, motion pesado). Pode estar superestimada
// pela mesma razão que institucional/youtube estavam — vale revisar
// quando houver mais dados reais de projetos autorais/documentais.
