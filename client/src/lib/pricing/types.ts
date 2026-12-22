// FLUI Pricing Engine v2 — tipos do contrato.
// Cada categoria tem entrada própria; projetos antigos de YouTube longo
// continuam válidos porque a união mantém exatamente os campos originais.

export type Categoria = "youtube-longform" | "videos-curtos";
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

export type OrigemCurto = "original" | "corte" | "adaptacao";
export type Gancho = "pronto" | "topicos" | "editor";
export type Repeticao = "unico" | "serie" | "template";
export type Legenda = "nenhuma" | "simples" | "animada";
export type CadenciaEntrega = "tudo-junto" | "semanal" | "ao-longo-do-mes";
export type ExtraCurto =
  | "capa-personalizada"
  | "roteiros-completos"
  | "versoes-adicionais"
  | "arquivos-editaveis";

interface EstimativaBase {
  material: Material;
  broll: Broll;
  motion: Motion;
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

interface ConfigPreco {
  versao: string;
  pisoHorasProjeto: number;
  taxas: Record<Posicionamento, number>;
  ajusteCliente: Record<Cliente, number>;
  urgencia: { ritmoHorasPorDia: number; adicionalMaximo: number };
  arredondamento: { limiar: number; passoAbaixo: number; passoAcima: number };
}

export interface ConfigCategoria extends ConfigPreco {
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
  motion: Record<Motion, number>;
  broll: Record<Broll, number>;
  audio: Record<Audio, number>;
  cor: Record<Cor, number>;
  revisaoPorRodada: number;
  entregaPorVideo: number;
  eficiencia: Record<Repeticao, [number, number, number, number]>;
  extras: Record<
    ExtraCurto,
    { horasPorVideo: number; horasFixas: number; usaEficiencia: boolean }
  >;
}
