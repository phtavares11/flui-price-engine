// Configuração da categoria Vídeos Curtos — parâmetros 3.0.0-beta.
// Especificação aprovada em 21/12/2026. Todos os números são hipóteses a
// calibrar com projetos reais. Sem multiplicador regional, por decisão do
// Paulo: região não explica trabalho e não entra no preço.

import type { ConfigVideosCurtos } from "../types";

export const videosCurtosConfig: ConfigVideosCurtos = {
  versao: "videos-curtos@3.0.0-beta",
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
  motion: { nenhum: 0, simples: 0.2, elaborado: 0.55 },
  broll: { nenhum: 0, fornecido: 0.1, "editor-busca": 0.25 },
  audio: { basico: 0.08, moderado: 0.18, completo: 0.35 },
  cor: { nenhuma: 0.03, simples: 0.08, look: 0.18 },
  revisaoPorRodada: 0.08,
  revisaoFracaoProjeto: 0.035,
  entregaPorVideo: 0.12,
  eficiencia: {
    unico: [1, 0.95, 0.9, 0.85],
    serie: [1, 0.92, 0.85, 0.78],
    template: [1, 0.9, 0.8, 0.7],
  },
  extras: {
    "capa-personalizada": {
      horasPorVideo: 0.2,
      horasFixas: 0,
      usaEficiencia: true,
    },
    "roteiros-completos": {
      horasPorVideo: 0.3,
      horasFixas: 0,
      usaEficiencia: false,
    },
    "versoes-adicionais": {
      horasPorVideo: 0.15,
      horasFixas: 0,
      usaEficiencia: true,
    },
    "arquivos-editaveis": {
      horasPorVideo: 0,
      horasFixas: 0.2,
      usaEficiencia: false,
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
