// Prazo saudável sugerido quando a pessoa não sabe / não tem prazo.
//
// Âncoras definidas pelo Paulo (dias corridos):
// - YouTube longo: fácil 5 · médio 10 · difícil 14.
// - Vídeo curto avulso: simples 3 · elaborado 5 · complexo 14.
//
// A âncora é piso de referência, não teto: duração acima da faixa,
// esforço total alto, pacote grande e cadência de entrega podem exigir
// mais dias para o prazo continuar saudável. A sugestão não é uma
// imposição do cliente e, por construção, não gera urgência no preço.

import type {
  EstimativaInput,
  NivelComplexidadePrazo,
  PrazoSugerido,
} from "./types";

const nivelPorPontos = (pontos: number): NivelComplexidadePrazo =>
  pontos <= 4 ? "simples" : pontos <= 11 ? "elaborado" : "complexo";

function pontosLongo(
  input: Extract<EstimativaInput, { categoria: "youtube-longform" }>
): number {
  const material = { organizado: 0, parcial: 1, desorganizado: 2 }[
    input.material
  ];
  const volume = { "ate-3x": 0, "3x-8x": 1, "mais-8x": 2, "nao-sei": 1 }[
    input.volumeBruto
  ];
  const roteiro = { fechado: 0, topicos: 1, "sem-roteiro": 2 }[
    input.roteiro
  ];
  const broll = { nenhum: 0, fornecido: 1, "editor-busca": 2 }[input.broll];
  const motion = { nenhum: 0, simples: 1, elaborado: 3 }[input.motion];
  const audio = { basico: 0, moderado: 1, completo: 3 }[input.audio];
  const cor = { nenhuma: 0, simples: 1, look: 2 }[input.cor];
  return (
    material +
    volume +
    roteiro +
    broll +
    motion +
    audio +
    cor +
    (input.revisoes - 1) +
    new Set(input.extras).size
  );
}

function pontosCurto(
  input: Extract<EstimativaInput, { categoria: "videos-curtos" }>
): number {
  const origem = { original: 0, adaptacao: 1, corte: 2 }[input.origem];
  const material = { organizado: 0, parcial: 1, desorganizado: 2 }[
    input.material
  ];
  const gancho = { pronto: 0, topicos: 1, editor: 2 }[input.gancho];
  const legenda = { nenhuma: 0, simples: 1, animada: 2 }[input.legenda];
  const broll = { nenhum: 0, fornecido: 1, "editor-busca": 2 }[input.broll];
  const motion = { nenhum: 0, simples: 1, elaborado: 3 }[input.motion];
  const audio = { basico: 0, moderado: 1, completo: 3 }[input.audio];
  const cor = { nenhuma: 0, simples: 1, look: 2 }[input.cor];
  return (
    origem +
    material +
    gancho +
    legenda +
    broll +
    motion +
    audio +
    cor +
    (input.revisoes - 1) +
    new Set(input.extras).size
  );
}

export function calcularPrazoSugerido(
  input: EstimativaInput,
  horasCentral: number,
  prazoConfortavelMinimo?: number
): PrazoSugerido {
  const nivel =
    input.categoria === "youtube-longform"
      ? nivelPorPontos(pontosLongo(input))
      : nivelPorPontos(pontosCurto(input));

  const ancora =
    input.categoria === "youtube-longform"
      ? { simples: 5, elaborado: 10, complexo: 14 }[nivel]
      : { simples: 3, elaborado: 5, complexo: 14 }[nivel];

  // Extrapolação suave fora das faixas citadas pelo Paulo: +1 dia a cada
  // 10 min além da referência no longo; +1 dia a cada 60 s além de 1 min
  // no curto. Duração menor nunca reduz a âncora.
  const ajusteDuracao =
    input.categoria === "youtube-longform"
      ? Math.ceil(
          Math.max(
            0,
            input.duracaoMinutos - (nivel === "simples" ? 15 : 25)
          ) / 10
        )
      : Math.ceil(Math.max(0, input.duracaoSegundos - 60) / 60);

  // Piso por esforço: ritmo saudável de até ~3h de edição por dia corrido,
  // mais 2 dias de respiro para briefing, revisões e entrega. É o que faz
  // pacote grande escalar além da âncora do avulso.
  const pisoEsforco = Math.ceil(horasCentral / 3) + 2;

  const dias = Math.max(
    ancora + ajusteDuracao,
    pisoEsforco,
    prazoConfortavelMinimo ?? 0
  );

  return {
    dias,
    nivel,
    diasCorridos: true,
    rotulo:
      nivel === "simples"
        ? "escopo simples"
        : nivel === "elaborado"
          ? "escopo elaborado"
          : "escopo complexo",
  };
}
