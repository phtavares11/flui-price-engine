// Configuração da categoria YouTube longform — parâmetros v2.0-beta.
// Todos os números são HIPÓTESES a calibrar (especificação seções 4, 5 e 9),
// não verdade de mercado. Mudança de parâmetro = nova versão.

import type { ConfigCategoria } from "../types";

export const youtubeLongformConfig: ConfigCategoria = {
  versao: "youtube-longform@2.0.0-beta",
  pisoHorasProjeto: 2,
  organizacao: {
    base: { fixo: 0.3, porMinuto: 0.01 },
    parcial: { fixo: 0.4, porMinuto: 0.02 },
    desorganizado: { fixo: 1.0, porMinuto: 0.05 },
  },
  selecao: {
    porMinuto: 0.04,
    fatorVolume: { "ate-3x": 0.7, "3x-8x": 1.0, "mais-8x": 1.5, "nao-sei": 1.0 },
  },
  montagem: { fixo: 0.5, porMinuto: 0.1, piso: 0.75 },
  storytelling: { fechado: 0.02, topicos: 0.05, "sem-roteiro": 0.09 },
  broll: { nenhum: 0, fornecido: 0.03, "editor-busca": 0.07 },
  motion: {
    nenhum: { fixo: 0, porMinuto: 0 },
    simples: { fixo: 0.4, porMinuto: 0.04 },
    elaborado: { fixo: 1.0, porMinuto: 0.12 },
  },
  audio: {
    basico: { fixo: 0, porMinuto: 0.02 },
    moderado: { fixo: 0.3, porMinuto: 0.05 },
    completo: { fixo: 0.8, porMinuto: 0.1 },
  },
  cor: {
    nenhuma: { fixo: 0, porMinuto: 0.01 },
    simples: { fixo: 0, porMinuto: 0.02 },
    look: { fixo: 0.4, porMinuto: 0.05 },
  },
  revisoes: { fixo: 0.15, porMinuto: 0.015 },
  entrega: { fixo: 0.3, porMinuto: 0.01 },
  extras: {
    legendas: { fixo: 0.3, porMinuto: 0.03 },
    thumbnail: { fixo: 0.75, porMinuto: 0 },
    "cortes-verticais": { fixo: 1.5, porMinuto: 0 },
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
  urgencia: { ritmoHorasPorDia: 5, adicionalMaximo: 0.5 },
  arredondamento: { limiar: 1000, passoAbaixo: 10, passoAcima: 50 },
};
