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
    | "dificuldade"
    | "cargaHoraria"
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
  const carga = parcial.cargaHoraria
    ? ` A carga é de cerca de ${horasFmt(parcial.cargaHoraria.horasPorDia)}h por dia no prazo ${
        parcial.cargaHoraria.origemPrazo === "informado"
          ? "informado"
          : "sugerido"
      } de ${parcial.cargaHoraria.prazoDias} dia(s).`
    : "";
  const dificuldade =
    parcial.dificuldade && parcial.dificuldade.adicionalPercentual >= 0.01
      ? ` A dificuldade é ${parcial.dificuldade.nivel} (${parcial.dificuldade.indice}/100: ${parcial.dificuldade.motivos.join(", ")}), com prêmio de risco de +${Math.round(parcial.dificuldade.adicionalPercentual * 100)}% sobre as horas — projeto difícil exige mais decisão e tem menos margem para retrabalho.`
      : parcial.dificuldade
        ? ` A dificuldade é ${parcial.dificuldade.nivel} (${parcial.dificuldade.indice}/100), sem prêmio relevante sobre as horas.`
        : "";
  const urgencia =
    parcial.urgencia && parcial.urgencia.adicionalPercentual > 0
      ? `${sugestao}${carga} Essa carga adiciona ${Math.round(
          parcial.urgencia.adicionalPercentual * 100
        )}% de urgência${
          parcial.cargaHoraria && parcial.cargaHoraria.horasPorDia > 14
            ? " — acima de 14h/dia, pelas premissas tende a não caber para uma pessoa só — emergência ou equipe, não urgência comum"
            : ""
        }.`
      : parcial.urgencia
        ? `${sugestao}${carga} Pelas premissas, cabe com folga nesse escopo, sem adicional de urgência.`
        : `${sugestao}${carga} Como não há prazo imposto, a estimativa está sem adicional de urgência; se precisar antes do prazo sugerido, ajuste o prazo para ver o impacto na carga e no valor.`;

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
    `especialistas, perto de ${moeda(parcial.precos.experiencia)}.${dificuldade}${urgencia} ` +
    `É uma referência para negociar com clareza, não um preço fixo: ` +
    `o valor final depende do profissional e do briefing completo.`
  );
}

export type { LinhaBreakdown };
