// Gera o texto de explicação a partir do breakdown.
// Nunca escrito à mão por cenário.

import type {
  EstimativaInput,
  EstimativaResult,
  LinhaBreakdown,
} from "./types";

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
    | "horas"
    | "etapas"
    | "precos"
    | "precosPorVideo"
    | "quantidadeVideos"
    | "taxaAplicada"
    | "ajusteCliente"
    | "prazoSugerido"
    | "urgencia"
  >
): string {
  const maiores = [...parcial.etapas]
    .filter(linha => (linha.horas ?? 0) > 0)
    .sort((a, b) => (b.horas ?? 0) - (a.horas ?? 0))
    .slice(0, 3)
    .map(linha => linha.rotulo.toLowerCase());

  const listaMaiores =
    maiores.length > 1
      ? `${maiores.slice(0, -1).join(", ")} e ${maiores[maiores.length - 1]}`
      : (maiores[0] ?? "edição");

  const ajuste =
    parcial.ajusteCliente.multiplicador !== 1
      ? `, com ${parcial.ajusteCliente.rotulo.toLowerCase()}`
      : "";
  const sugestao = parcial.prazoSugerido
    ? ` Prazo sugerido pela FLUI: ${parcial.prazoSugerido.dias} dias corridos para esse ${parcial.prazoSugerido.rotulo}.`
    : "";
  const urgencia =
    parcial.urgencia && parcial.urgencia.adicionalPercentual > 0
      ? `${sugestao} O prazo informado de ${parcial.urgencia.prazoPedidoDias} dia(s) adiciona ${Math.round(
          parcial.urgencia.adicionalPercentual * 100
        )}% de urgência.`
      : parcial.urgencia
        ? `${sugestao} O prazo informado de ${parcial.urgencia.prazoPedidoDias} dia(s) é confortável para esse escopo, sem adicional de urgência.`
        : `${sugestao} Como não há prazo imposto, a estimativa está sem adicional de urgência; se precisar antes do prazo sugerido, ajuste o prazo para ver o impacto.`;

  const escopo =
    input.categoria === "videos-curtos"
      ? input.quantidadeVideos === 1
        ? `para 1 vídeo curto de cerca de ${input.duracaoSegundos} segundos com esse escopo`
        : `para um lote de ${input.quantidadeVideos} vídeos curtos de cerca de ${input.duracaoSegundos} segundos cada`
      : `para um vídeo de ${input.duracaoMinutos} minutos com esse escopo`;

  const mediaPorVideo =
    input.categoria === "videos-curtos" &&
    input.quantidadeVideos > 1 &&
    parcial.precosPorVideo
      ? ` No Equilíbrio, isso dá cerca de ${moeda(parcial.precosPorVideo.equilibrio)} por vídeo.`
      : "";

  return (
    `Estimamos cerca de ${horasFmt(parcial.horas.central)} horas de trabalho ` +
    `${escopo} — a maior parte em ${listaMaiores}. Para um editor intermediário ` +
    `(Equilíbrio, ${moeda(parcial.taxaAplicada.equilibrio)}/h)${ajuste}, ` +
    `a referência é ${moeda(parcial.precos.equilibrio)}.${mediaPorVideo} ` +
    `Editores iniciantes tendem a cobrar perto de ${moeda(parcial.precos.economia)}; ` +
    `especialistas, perto de ${moeda(parcial.precos.experiencia)}.${urgencia} ` +
    `É uma referência para negociar com clareza, não um preço fixo: ` +
    `o valor final depende do profissional e do briefing completo.`
  );
}

export type { LinhaBreakdown };
