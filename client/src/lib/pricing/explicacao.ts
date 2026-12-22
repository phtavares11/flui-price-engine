// Gera o texto de explicação a partir do breakdown (especificação 6.4).
// Nunca escrito à mão por cenário.

import type { EstimativaInput, EstimativaResult, LinhaBreakdown } from "./types";

const moeda = (valor: number) =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  }).format(valor);

const horasFmt = (valor: number) =>
  valor.toLocaleString("pt-BR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });

export function gerarExplicacao(
  input: EstimativaInput,
  parcial: Pick<
    EstimativaResult,
    "horas" | "etapas" | "precos" | "taxaAplicada" | "ajusteCliente" | "urgencia"
  >,
): string {
  const maiores = [...parcial.etapas]
    .filter((linha) => (linha.horas ?? 0) > 0)
    .sort((a, b) => (b.horas ?? 0) - (a.horas ?? 0))
    .slice(0, 3)
    .map((linha) => linha.rotulo.toLowerCase());

  const listaMaiores =
    maiores.length > 1
      ? `${maiores.slice(0, -1).join(", ")} e ${maiores[maiores.length - 1]}`
      : maiores[0] ?? "edição";

  const ajuste =
    parcial.ajusteCliente.multiplicador !== 1
      ? `, com ${parcial.ajusteCliente.rotulo.toLowerCase()}`
      : "";
  const urgencia =
    parcial.urgencia && parcial.urgencia.adicionalPercentual > 0
      ? ` O prazo de ${parcial.urgencia.prazoPedidoDias} dia(s) adiciona ${Math.round(
          parcial.urgencia.adicionalPercentual * 100,
        )}% de urgência.`
      : parcial.urgencia
        ? ` O prazo de ${parcial.urgencia.prazoPedidoDias} dia(s) é confortável para esse escopo, sem adicional de urgência.`
        : " Sem prazo definido, a estimativa assume ritmo normal, sem adicional de urgência.";

  return (
    `Estimamos cerca de ${horasFmt(parcial.horas.central)} horas de trabalho ` +
    `para um vídeo de ${input.duracaoMinutos} minutos com esse escopo — ` +
    `a maior parte em ${listaMaiores}. Para um editor intermediário ` +
    `(Equilíbrio, ${moeda(parcial.taxaAplicada.equilibrio)}/h)${ajuste}, ` +
    `a referência é ${moeda(parcial.precos.equilibrio)}. ` +
    `Editores iniciantes tendem a cobrar perto de ${moeda(parcial.precos.economia)}; ` +
    `especialistas, perto de ${moeda(parcial.precos.experiencia)}.${urgencia} ` +
    `É uma referência para negociar com clareza, não um preço fixo: ` +
    `o valor final depende do profissional e do briefing completo.`
  );
}

export type { LinhaBreakdown };
