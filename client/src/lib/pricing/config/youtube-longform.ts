// Configuração da categoria YouTube longform — parâmetros v3.0-beta.
// Todos os números são HIPÓTESES a calibrar (especificação seções 4, 5 e 9),
// não verdade de mercado. Mudança de parâmetro = nova versão.

import type { ConfigCategoria } from "../types";

export const youtubeLongformConfig: ConfigCategoria = {
  versao: "youtube-longform@3.1.0-beta",
  pisoHorasProjeto: 2,
  organizacao: {
    base: { fixo: 0.3, porMinuto: 0.01 },
    parcial: { fixo: 0.4, porMinuto: 0.02 },
    desorganizado: { fixo: 1.0, porMinuto: 0.075 },
  },
  selecao: {
    // Minutos brutos representativos de cada faixa × custo de decupagem.
    porMinutoBruto: 0.011,
    multiplicadorVolume: {
      "ate-3x": 2,
      "3x-8x": 5.5,
      "mais-8x": 10,
      "nao-sei": 5.5,
    },
  },
  montagem: { fixo: 0.5, porMinuto: 0.1, piso: 0.75 },
  storytelling: { fechado: 0.02, topicos: 0.05, "sem-roteiro": 0.115 },
  broll: { nenhum: 0, fornecido: 0.03, "editor-busca": 0.07 },
  // Motion v7: simples ≈ preferência discreta (10% animado, cenas simples,
  // abertura de template); elaborado ≈ bastante movimento (35% animado,
  // cenas complexas, abertura mista). Densidade é interna ao modelo.
  motion: {
    nenhum: { densidade: 0, minutosTrabalhoPorMinutoAnimado: 0, aberturaCriar: 0 },
    simples: { densidade: 0.1, minutosTrabalhoPorMinutoAnimado: 25, aberturaCriar: 0.5 },
    elaborado: { densidade: 0.35, minutosTrabalhoPorMinutoAnimado: 85, aberturaCriar: 2 },
  },
  audio: {
    basico: { fixo: 0, porMinuto: 0.02 },
    moderado: { fixo: 0.3, porMinuto: 0.05 },
    completo: { fixo: 0.8, porMinuto: 0.12 },
  },
  cor: {
    nenhuma: { fixo: 0, porMinuto: 0.01 },
    simples: { fixo: 0, porMinuto: 0.02 },
    look: { fixo: 0.4, porMinuto: 0.065 },
  },
  revisoes: { fixo: 0.15, porMinuto: 0.015 },
  revisoesFracaoProjeto: 0.04,
  entrega: { fixo: 0.3, porMinuto: 0.01 },
  extras: {
    legendas: { fixo: 0.3, porMinuto: 0.03 },
    thumbnail: { fixo: 0.75, porMinuto: 0 },
    "cortes-verticais": { fixo: 2.0, porMinuto: 0 },
  },
  interacoes: {
    selecaoMaterialDesorganizado: 0.25,
    storytellingSemRoteiroMuitoBruto: 0.2,
    revisoesMotionAudioElaborados: 0.15,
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
  arredondamento: { limiar: 1000, passoAbaixo: 10, passoAcima: 50 },
};
