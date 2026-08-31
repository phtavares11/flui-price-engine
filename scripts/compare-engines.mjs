import { calcularOrcamento } from "../client/src/lib/pricing-engine.ts";

const categoryBase = { institucional: 1100, youtube: 850, autoral: 1450 };
const audioAddOn = { basico: 0, moderado: 350, completo: 720 };
const motionAddOn = { nenhum: 0, simples: 320, elaborado: 850 };
const materialAddOn = { organizado: 0, parcial: 280, desorganizado: 640 };
const roundToFifty = (value) => Math.max(50, Math.round(value / 50) * 50);
const urgencyForDeadline = (days) => {
  if (days === undefined) return 0;
  if (days <= 3) return 20;
  if (days <= 7) return 12;
  if (days <= 14) return 6;
  return 0;
};
function calcularAntigo(input) {
  const duration = Math.max(1, input.duracaoMinutos);
  const durationMultiplier = 0.78 + Math.log2(duration + 1) * 0.3;
  const effortBase = categoryBase[input.categoria] * durationMultiplier + audioAddOn[input.audio] + motionAddOn[input.motion] + materialAddOn[input.material];
  const urgencyPercent = urgencyForDeadline(input.prazoDiasPedido);
  const urgencyMultiplier = 1 + urgencyPercent / 100;
  const typical = roundToFifty(effortBase * 1.18 * urgencyMultiplier);
  const low = roundToFifty(typical * 0.82);
  const high = roundToFifty(typical * 1.32);
  return { low, typical, high, urgencyPercent };
}
const tests = {
  A: { categoria: "youtube", duracaoMinutos: 12, audio: "moderado", motion: "simples", material: "organizado", prazoDiasPedido: undefined },
  B: { categoria: "institucional", duracaoMinutos: 5, audio: "basico", motion: "nenhum", material: "organizado", prazoDiasPedido: 2 },
};
for (const [name, input] of Object.entries(tests)) {
  console.log(name, JSON.stringify({ antigo: calcularAntigo(input), atual: calcularOrcamento(input) }));
}
