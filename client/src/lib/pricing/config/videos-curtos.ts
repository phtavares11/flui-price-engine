// Configuração da categoria Vídeos Curtos — parâmetros 3.0.0-beta.
// Especificação aprovada em 21/12/2026. Todos os números são hipóteses a
// calibrar com projetos reais. Sem multiplicador regional, por decisão do
// Paulo: região não explica trabalho e não entra no preço.

import type { ConfigVideosCurtos } from "../types";

export const videosCurtosConfig: ConfigVideosCurtos = {
  versao: "videos-curtos@3.1.0-beta",
  pisoHorasProjeto: 1.5,
  setup: {
    avulso: 0.3,
    identidadePorItem: 0.1,
    pacoteBase: 0.6,
    pacoteIdentidade: 0.2,
    pacoteGrande: 0.25,
    limitePacoteGrande: 20,
  },
  organizacaoSelecao: { original: 0.15, adaptacao: 0.25, corte: 0.35 },
  materialAdicional: { organizado: 0, parcial: 0.15, desorganizado: 0.35 },
  montagem: { fixo: 0.35, porSegundo: 0.004 },
  gancho: { pronto: 0.05, topicos: 0.15, editor: 0.3 },
  legenda: { nenhuma: 0, simples: 0.15, animada: 0.35 },
  // Motion v7: cenas pela duração; a abertura de identidade entra uma vez
  // no lote (linha própria no motor), nunca por vídeo.
  motion: {
    nenhum: { densidade: 0, minutosTrabalhoPorMinutoAnimado: 0, aberturaCriar: 0 },
    simples: { densidade: 0.2, minutosTrabalhoPorMinutoAnimado: 50, aberturaCriar: 0.5 },
    elaborado: { densidade: 0.35, minutosTrabalhoPorMinutoAnimado: 85, aberturaCriar: 2 },
  },
  broll: { nenhum: 0, fornecido: 0.1, "editor-busca": 0.25 },
  audio: { basico: 0.08, moderado: 0.18, completo: 0.35 },
  cor: { nenhuma: 0.03, simples: 0.08, look: 0.18 },
  revisaoPorRodada: 0.08,
  revisaoFracaoProjeto: 0.035,
  entregaPorVideo: 0.12,
  reaproveitamento: {
    unico: { motion: 1, montagem: 1, audio: 1, "revisao-exportacao": 1 },
    serie: { motion: 0.55, montagem: 0.85, audio: 0.95, "revisao-exportacao": 1 },
    template: { motion: 0.3, montagem: 0.65, audio: 0.85, "revisao-exportacao": 1 },
  },
  extras: {
    "capa-personalizada": {
      horasPorVideo: 0.2,
      horasFixas: 0,
      componente: "motion",
    },
    "roteiros-completos": {
      horasPorVideo: 0.3,
      horasFixas: 0,
      componente: "montagem",
    },
    "versoes-adicionais": {
      horasPorVideo: 0.15,
      horasFixas: 0,
      componente: "motion",
    },
    "arquivos-editaveis": {
      horasPorVideo: 0,
      horasFixas: 0.2,
      componente: "revisao-exportacao",
    },
  },
  taxas: { economia: 35, equilibrio: 55, experiencia: 90 },
  ajusteCliente: {
    "criador-comecando": 1.0,
    "canal-estabelecido": 1.1,
    "empresa-comercial": 1.25,
  },
  dificuldade: { limiar: 25, escala: 94, tetoAdicional: 0.4, expoente: 1.25 },
  urgencia: {
    pontos: [
      [5.5, 1],
      [7, 1.08],
      [8, 1.16],
      [11, 1.45],
      [14, 1.8],
      [18, 2.25],
      [22, 2.65],
      [30, 3],
    ],
  },
  // A tabela dourada usa múltiplos de R$ 10 até R$ 2.000 (ex.: 1.310/1.370).
  arredondamento: { limiar: 2000, passoAbaixo: 10, passoAcima: 50 },
};
