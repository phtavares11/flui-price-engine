// FLUI Pricing Engine v2 — tipos do contrato (especificação seção 7.1).

export type Categoria = "youtube-longform"; // cresce via configuração
export type Material = "organizado" | "parcial" | "desorganizado";
export type VolumeBruto = "ate-3x" | "3x-8x" | "mais-8x" | "nao-sei";
export type Roteiro = "fechado" | "topicos" | "sem-roteiro";
export type Broll = "nenhum" | "fornecido" | "editor-busca";
export type Motion = "nenhum" | "simples" | "elaborado";
export type Audio = "basico" | "moderado" | "completo";
export type Cor = "nenhuma" | "simples" | "look";
export type Cliente =
  | "criador-comecando"
  | "canal-estabelecido"
  | "empresa-comercial";
export type Extra = "legendas" | "thumbnail" | "cortes-verticais";
export type Posicionamento = "economia" | "equilibrio" | "experiencia";

export interface EstimativaInput {
  categoria: Categoria;
  duracaoMinutos: number; // 1–240, finito
  material: Material;
  volumeBruto: VolumeBruto;
  roteiro: Roteiro;
  broll: Broll;
  motion: Motion;
  audio: Audio;
  cor: Cor;
  revisoes: 1 | 2 | 3;
  cliente: Cliente;
  prazoDias: number | null; // null = sem pressa
  extras: Extra[];
}

export interface LinhaBreakdown {
  rotulo: string;
  horas?: number;
  detalhe: string;
}

export interface EstimativaResult {
  modeloVersao: string;
  configVersao: string;
  horas: { central: number; min: number; max: number };
  etapas: LinhaBreakdown[]; // 10 etapas + extras, só horas > 0
  precos: Record<Posicionamento, number>; // já arredondados
  taxaAplicada: Record<Posicionamento, number>;
  ajusteCliente: { multiplicador: number; rotulo: string };
  urgencia: {
    prazoConfortavelDias: number;
    prazoPedidoDias: number;
    adicionalPercentual: number;
  } | null;
  confianca: {
    pontuacao: number;
    nivel: "alta" | "media" | "baixa";
    motivos: string[];
  };
  explicacao: string;
  avisos: string[];
}

/** Parâmetros de uma etapa: horas = fixo + porMinuto * duração. */
export interface EtapaParams {
  fixo: number;
  porMinuto: number;
  piso?: number;
}

export interface ConfigCategoria {
  versao: string;
  pisoHorasProjeto: number;
  organizacao: {
    base: EtapaParams;
    parcial: EtapaParams;
    desorganizado: EtapaParams;
  };
  selecao: { porMinuto: number; fatorVolume: Record<VolumeBruto, number> };
  montagem: EtapaParams;
  storytelling: Record<Roteiro, number>; // horas por minuto final
  broll: Record<Broll, number>;
  motion: Record<Motion, EtapaParams>;
  audio: Record<Audio, EtapaParams>;
  cor: Record<Cor, EtapaParams>;
  revisoes: EtapaParams; // por rodada
  entrega: EtapaParams;
  extras: Record<Extra, EtapaParams>;
  interacoes: {
    selecaoMaterialDesorganizado: number; // +25%
    storytellingSemRoteiroMuitoBruto: number; // +20%
    revisoesMotionAudioElaborados: number; // +15%
  };
  taxas: Record<Posicionamento, number>;
  ajusteCliente: Record<Cliente, number>;
  urgencia: { ritmoHorasPorDia: number; adicionalMaximo: number };
  arredondamento: { limiar: number; passoAbaixo: number; passoAcima: number };
}
