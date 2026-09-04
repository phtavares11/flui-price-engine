import { calcularOrcamento, type OrcamentoInput } from "../client/src/lib/pricing-engine";

const tests: Record<string, OrcamentoInput> = {
  A: {
    categoria: "youtube",
    duracaoMinutos: 12,
    audio: "moderado",
    motion: "simples",
    material: "organizado",
    prazoDiasPedido: undefined,
  },
  B: {
    categoria: "institucional",
    duracaoMinutos: 5,
    audio: "basico",
    motion: "nenhum",
    material: "organizado",
    prazoDiasPedido: 2,
  },
};

for (const [name, input] of Object.entries(tests)) {
  const result = calcularOrcamento(input);
  console.log(name, JSON.stringify(result));
  if (!(result.preco.low <= result.preco.typical && result.preco.typical <= result.preco.high)) {
    throw new Error(`${name}: faixa fora de ordem`);
  }
}

const categorias = ["institucional", "youtube", "autoral"] as const;
const audios = ["basico", "moderado", "completo"] as const;
const motions = ["nenhum", "simples", "elaborado"] as const;
const materiais = ["organizado", "parcial", "desorganizado"] as const;
let combinations = 0;

for (const categoria of categorias) {
  for (const audio of audios) {
    for (const motion of motions) {
      for (const material of materiais) {
        for (const prazoDiasPedido of [undefined, 1, 3, 30]) {
          const result = calcularOrcamento({
            categoria,
            duracaoMinutos: 12,
            audio,
            motion,
            material,
            prazoDiasPedido,
          });
          if (!(result.preco.low <= result.preco.typical && result.preco.typical <= result.preco.high)) {
            throw new Error(`combinação inválida: ${categoria}/${audio}/${motion}/${material}/${prazoDiasPedido}`);
          }
          combinations += 1;
        }
      }
    }
  }
}

console.log(`invariants: ${combinations} combinations passed`);
