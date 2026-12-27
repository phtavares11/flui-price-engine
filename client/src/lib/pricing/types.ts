// FLUI Pricing Engine v2 — tipos do contrato.
// Cada categoria tem entrada própria; projetos antigos de YouTube longo
// continuam válidos porque a união mantém exatamente os campos originais.

export type Categoria = "youtube-longform" | "videos-curtos";
export type Material = "organizado" | "parcial" | "desorganizado";
export type VolumeBruto = "ate-3x" | "3x-8x" | "mais-8x" | "nao-sei";
export type Roteiro = "fechado" | "topicos" | "sem-roteiro";
export type Broll = "nenhum" | "fornecido" | "editor-busca";
export type Motion = "nenhum" | "simples" | "elaborado";
// Identidade visual que o motion usa. Quem contrata sabe responder; a
// densidade de motion continua decisão do editor e do modelo (v7).
export type IdentidadeVisual =
  | "pronta-organizada"
  | "pronta-desorganizada"
  | "criar";
export type Audio = "basico" | "moderado" | "completo";
export type Cor = "nenhuma" | "simples" | "look";
export type Cliente =
  | "criador-comecando"
  | "canal-estabelecido"
  | "empresa-comercial";
export type Extra = "legendas" | "thumbnail" | "cortes-verticais";
export type Posicionamento = "economia" | "equilibrio" | "experiencia";

export type OrigemCurto = "original" | "corte" | "adaptacao";
export type Gancho = "pronto" | "topicos" | "editor";
export type Repeticao = "unico" | "serie" | "template";
export type Legenda = "nenhuma" | "simples" | "animada";
export type CadenciaEntrega = "tudo-junto" | "semanal" | "ao-longo-do-mes";
export type ComponenteCurto =
  | "motion"
  | "montagem"
  | "audio"
  | "revisao-exportacao";
export type ExtraCurto =
  | "capa-personalizada"
  | "roteiros-completos"
  | "versoes-adicionais"
  | "arquivos-editaveis";

interface EstimativaBase {
  material: Material;
  broll: Broll;
  motion: Motion;
  // Opcional: projetos salvos antes da v7 não têm o campo; o motor assume
  // "criar" (abertura cheia) para não subestimar o trabalho.
  identidadeVisual?: IdentidadeVisual;
  audio: Audio;
  cor: Cor;
  revisoes: 1 | 2 | 3;
  cliente: Cliente;
  prazoDias: number | null; // null = não sei/sem prazo; FLUI sugere prazo saudável
}

export interface EstimativaYoutubeInput extends EstimativaBase {
  categoria: "youtube-longform";
  duracaoMinutos: number; // 1–240, finito
  volumeBruto: VolumeBruto;
  roteiro: Roteiro;
  extras: Extra[];
}

export interface EstimativaVideosCurtosInput extends EstimativaBase {
  categoria: "videos-curtos";
  origem: OrigemCurto;
  quantidadeVideos: number; // inteiro, 1–60
  duracaoSegundos: number; // duração média final, 5–180
  gancho: Gancho;
  repeticao: Repeticao;
  legenda: Legenda;
  cadenciaEntrega: CadenciaEntrega;
  extras: ExtraCurto[];
}

export type EstimativaInput =
  | EstimativaYoutubeInput
  | EstimativaVideosCurtosInput;

export type NivelComplexidadePrazo = "simples" | "elaborado" | "complexo";

export interface PrazoSugerido {
  dias: number;
  nivel: NivelComplexidadePrazo;
  diasCorridos: true;
  rotulo: string;
}

export type NivelDificuldade = "baixa" | "moderada" | "alta" | "extrema";
export type NivelCargaHoraria =
  | "saudavel"
  | "apertada"
  | "urgente"
  | "emergencia";

export interface Dificuldade {
  indice: number; // 0–100, derivado das respostas
  nivel: NivelDificuldade;
  adicionalPercentual: number; // prêmio de risco/senioridade, com teto
  motivos: string[];
}

export interface CargaHoraria {
  horasPorDia: number;
  prazoDias: number;
  origemPrazo: "informado" | "sugerido";
  nivel: NivelCargaHoraria;
  adicionalPercentual: number; // 0 quando o prazo é sugerido/saudável
}

export interface LinhaBreakdown {
  rotulo: string;
  horas?: number;
  detalhe: string;
}

export interface EstimativaResult {
  modeloVersao: string;
  configVersao: string;
  // Opcionais para ler resultados salvos antes da categoria de curtos.
  categoria?: Categoria;
  quantidadeVideos?: number;
  precosPorVideo?: Record<Posicionamento, number>;
  horasPorVideo?: number;
  horas: { central: number; min: number; max: number };
  etapas: LinhaBreakdown[];
  precos: Record<Posicionamento, number>; // total do projeto/lote, arredondado
  taxaAplicada: Record<Posicionamento, number>;
  ajusteCliente: { multiplicador: number; rotulo: string };
  // Opcional para ler resultados salvos antes do prazo sugerido.
  prazoSugerido?: PrazoSugerido;
  // Opcionais para ler resultados salvos antes do engine v3.
  dificuldade?: Dificuldade;
  cargaHoraria?: CargaHoraria;
  urgencia: {
    prazoConfortavelDias: number;
    prazoPedidoDias: number;
    adicionalPercentual: number;
    // Campos do v3; ausentes em resultados salvos antigos.
    cargaHorasPorDia?: number;
    nivelCarga?: NivelCargaHoraria;
    multiplicador?: number;
  } | null;
  confianca: {
    pontuacao: number;
    nivel: "alta" | "media" | "baixa";
    motivos: string[];
  };
  explicacao: string;
  avisos: string[];
}

/**
 * Etapa de motion (hipótese v7): abertura fixa de identidade, cobrada uma
 * vez, + cenas = minutos animados (duração × densidade interna) com
 * reaproveitamento de elementos após os 2 primeiros minutos animados.
 * A densidade nunca é perguntada ao contratante.
 */
export interface MotionParams {
  densidade: number; // fração do vídeo que o modelo assume animada
  minutosTrabalhoPorMinutoAnimado: number;
  aberturaCriar: number; // horas, uma vez só, ao criar a identidade
}

/** Parâmetros de uma etapa: horas = fixo + porMinuto * duração. */
export interface EtapaParams {
  fixo: number;
  porMinuto: number;
  piso?: number;
}

interface ConfigPreco {
  versao: string;
  pisoHorasProjeto: number;
  taxas: Record<Posicionamento, number>;
  ajusteCliente: Record<Cliente, number>;
  dificuldade: {
    limiar: number; // abaixo disso, sem prêmio
    escala: number; // índice em que o prêmio atinge o teto
    tetoAdicional: number;
    expoente: number;
  };
  urgencia: {
    // Curva por carga (h/dia → multiplicador), interpolada e com teto.
    pontos: [number, number][];
  };
  arredondamento: { limiar: number; passoAbaixo: number; passoAcima: number };
}

export interface ConfigCategoria extends ConfigPreco {
  organizacao: {
    base: EtapaParams;
    parcial: EtapaParams;
    desorganizado: EtapaParams;
  };
  selecao: {
    // Decupagem nasce dos minutos brutos, não só do vídeo final.
    porMinutoBruto: number;
    multiplicadorVolume: Record<VolumeBruto, number>;
  };
  montagem: EtapaParams;
  storytelling: Record<Roteiro, number>; // horas por minuto final
  broll: Record<Broll, number>;
  motion: Record<Motion, MotionParams>;
  audio: Record<Audio, EtapaParams>;
  cor: Record<Cor, EtapaParams>;
  revisoes: EtapaParams; // piso por rodada
  revisoesFracaoProjeto: number; // fração do projeto por rodada
  entrega: EtapaParams;
  extras: Record<Extra, EtapaParams>;
  interacoes: {
    selecaoMaterialDesorganizado: number;
    storytellingSemRoteiroMuitoBruto: number;
    revisoesMotionAudioElaborados: number;
  };
}

export interface ConfigVideosCurtos extends ConfigPreco {
  setup: {
    avulso: number;
    identidadePorItem: number;
    pacoteBase: number;
    pacoteIdentidade: number;
    pacoteGrande: number;
    limitePacoteGrande: number;
  };
  organizacaoSelecao: Record<OrigemCurto, number>;
  materialAdicional: Record<Material, number>;
  montagem: { fixo: number; porSegundo: number };
  gancho: Record<Gancho, number>;
  legenda: Record<Legenda, number>;
  motion: Record<Motion, MotionParams>;
  broll: Record<Broll, number>;
  audio: Record<Audio, number>;
  cor: Record<Cor, number>;
  revisaoPorRodada: number; // piso por rodada, por vídeo
  revisaoFracaoProjeto: number; // fração do subtotal por vídeo, por rodada
  entregaPorVideo: number;
  // Reaproveitamento por componente a partir do segundo vídeo (v7):
  // motion reaproveita muito, montagem médio, áudio pouco, revisão e
  // exportação nada. Substitui o fator global de eficiência da v3.
  reaproveitamento: Record<Repeticao, Record<ComponenteCurto, number>>;
  extras: Record<
    ExtraCurto,
    { horasPorVideo: number; horasFixas: number; componente: ComponenteCurto }
  >;
}
