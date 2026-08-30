import { calcularOrcamento } from "../client/src/lib/pricing-engine.ts";

const tests = {
  A: {
    input: {
      categoria: "youtube",
      duracaoMinutos: 12,
      audio: "moderado",
      motion: "simples",
      material: "organizado",
      prazoDiasPedido: undefined,
    },
    expected: { central: 55, low: 2200, typical: 4263, high: 7700 },
  },
  B: {
    input: {
      categoria: "institucional",
      duracaoMinutos: 5,
      audio: "basico",
      motion: "nenhum",
      material: "organizado",
      prazoDiasPedido: 2,
    },
    expected: { central: 13.5, low: 610, typical: 610, high: 2135 },
  },
};

for (const [name, test] of Object.entries(tests)) {
  const output = calcularOrcamento(test.input);
  console.log(JSON.stringify({
    test: name,
    input: test.input,
    output: {
      horasCentral: output.horas.central,
      prazoConfortavelDias: output.urgencia?.prazoConfortavelDias ?? null,
      adicionalAplicado: output.urgencia?.adicionalAplicado ?? null,
      low: output.preco.low,
      typical: output.preco.typical,
      high: output.preco.high,
    },
    expected: test.expected,
  }));
}
