import { calcularOrcamento as calcularMain, type OrcamentoInput } from "./main-pricing-engine";
import { calcularOrcamento as calcularPr1 } from "./pr-1-pricing-engine";

const cases: Record<string, OrcamentoInput> = {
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

for (const [name, input] of Object.entries(cases)) {
  const main = calcularMain(input);
  const pr1 = calcularPr1(input);
  console.log(JSON.stringify({
    case: name,
    main: { horas: main.horas, complexidade: main.complexidade, taxaTypical: main.taxaTypical, preco: main.preco, urgencia: main.urgencia },
    pr1: { horas: pr1.horas, complexidade: pr1.complexidade, taxaTypical: pr1.taxaTypical, preco: pr1.preco, urgencia: pr1.urgencia },
  }, null, 2));
}
