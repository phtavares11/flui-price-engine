// FLUI — Editorial de Precisão: adapter isolado do motor de preço.
// Este módulo concentra toda a lógica determinística para que a UI apenas envie e apresente dados.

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

export interface OrcamentoResult {
  low: number;
  typical: number;
  high: number;
  urgencyPercent: number;
}

const categoryBase: Record<Categoria, number> = {
  institucional: 1100,
  youtube: 850,
  autoral: 1450,
};

const audioAddOn: Record<Audio, number> = {
  basico: 0,
  moderado: 350,
  completo: 720,
};

const motionAddOn: Record<Motion, number> = {
  nenhum: 0,
  simples: 320,
  elaborado: 850,
};

const materialAddOn: Record<Material, number> = {
  organizado: 0,
  parcial: 280,
  desorganizado: 640,
};

function roundToFifty(value: number) {
  return Math.max(50, Math.round(value / 50) * 50);
}

function urgencyForDeadline(days: number | undefined) {
  if (days === undefined) return 0;
  if (days <= 3) return 20;
  if (days <= 7) return 12;
  if (days <= 14) return 6;
  return 0;
}

/**
 * Motor demonstrativo do MVP. A assinatura é estável para futura conexão com
 * um serviço de pricing real sem duplicar regras na camada visual.
 */
export function calcularOrcamento(input: OrcamentoInput): OrcamentoResult {
  const duration = Math.max(1, input.duracaoMinutos);
  const durationMultiplier = 0.78 + Math.log2(duration + 1) * 0.3;
  const effortBase =
    categoryBase[input.categoria] * durationMultiplier +
    audioAddOn[input.audio] +
    motionAddOn[input.motion] +
    materialAddOn[input.material];

  const urgencyPercent = urgencyForDeadline(input.prazoDiasPedido);
  const urgencyMultiplier = 1 + urgencyPercent / 100;
  const typical = roundToFifty(effortBase * 1.18 * urgencyMultiplier);
  const low = roundToFifty(typical * 0.82);
  const high = roundToFifty(typical * 1.32);

  return { low, typical, high, urgencyPercent };
}
