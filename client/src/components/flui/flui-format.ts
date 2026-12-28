// Rótulos, formatação e imagens compartilhados entre landing, calculadora
// e área do usuário (Fase C). Nenhuma regra de preço mora aqui — o motor
// continua em client/src/lib/pricing.

import type {
  Audio,
  Broll,
  CadenciaEntrega,
  Categoria,
  Cliente,
  Cor,
  EstimativaInput,
  EstimativaResult,
  Extra,
  ExtraCurto,
  Gancho,
  IdentidadeVisual,
  Legenda,
  Material,
  Motion,
  OrigemCurto,
  Repeticao,
  Roteiro,
  VolumeBruto,
} from "@/lib/pricing";
import type { SavedProject } from "@/lib/flui-data";

export type WizardAnswers = {
  categoria: Categoria;
  duracaoMinutos?: number;
  origem?: OrigemCurto;
  quantidadeVideos?: number;
  duracaoSegundos?: number;
  gancho?: Gancho;
  repeticao?: Repeticao;
  legenda?: Legenda;
  cadenciaEntrega?: CadenciaEntrega;
  extrasCurtos: ExtraCurto[];
  material?: Material;
  volumeBruto?: VolumeBruto;
  roteiro?: Roteiro;
  broll?: Broll;
  motion?: Motion;
  identidadeVisual?: IdentidadeVisual;
  cor?: Cor;
  audio?: Audio;
  revisoes?: 1 | 2 | 3;
  cliente?: Cliente;
  extras: Extra[];
  // undefined = ainda não escolheu; null = não sei/sem prazo (escolha consciente; FLUI sugere).
  prazoDias?: number | null;
};

export const HERO_IMAGE = "/images/flui-hero.webp";
export const YOUTUBE_IMAGE = "/images/flui-youtube.webp";
export const LOGO_IMAGE = "/images/flui-logo.png";

export const initialAnswers: WizardAnswers = {
  categoria: "youtube-longform",
  quantidadeVideos: 12,
  duracaoSegundos: 45,
  cadenciaEntrega: "tudo-junto",
  revisoes: 2,
  extras: [],
  extrasCurtos: [],
};

export const materialLabels: Record<Material, string> = {
  organizado: "Organizado e nomeado",
  parcial: "Parcialmente organizado",
  desorganizado: "Desorganizado",
};
export const volumeLabels: Record<VolumeBruto, string> = {
  "ate-3x": "Até 3×",
  "3x-8x": "De 3× a 8×",
  "mais-8x": "Mais de 8×",
  "nao-sei": "Não sei",
};
export const roteiroLabels: Record<Roteiro, string> = {
  fechado: "Roteiro fechado",
  topicos: "Tópicos / estrutura",
  "sem-roteiro": "Sem roteiro",
};
export const brollLabels: Record<Broll, string> = {
  nenhum: "Não precisa",
  fornecido: "Eu forneço",
  "editor-busca": "O editor busca",
};
export const motionLabels: Record<Motion, string> = {
  nenhum: "Nenhum",
  simples: "Simples",
  elaborado: "Elaborado",
};
export const identidadeLabels: Record<IdentidadeVisual, string> = {
  "pronta-organizada": "Pronta e organizada",
  "pronta-desorganizada": "Pronta, mas bagunçada",
  criar: "Criar uma identidade",
};
export const corLabels: Record<Cor, string> = {
  nenhuma: "Nenhuma",
  simples: "Correção simples",
  look: "Look elaborado",
};
export const audioLabels: Record<Audio, string> = {
  basico: "Básico",
  moderado: "Moderado",
  completo: "Completo",
};
export const clienteLabels: Record<Cliente, string> = {
  "criador-comecando": "Criador começando",
  "canal-estabelecido": "Canal estabelecido ou monetizado",
  "empresa-comercial": "Empresa ou uso comercial",
};
export const extraLabels: Record<Extra, string> = {
  legendas: "Legendas embutidas",
  thumbnail: "Thumbnail",
  "cortes-verticais": "3 cortes verticais",
};
export const categoriaLabels: Record<Categoria, string> = {
  "youtube-longform": "YouTube longo",
  "videos-curtos": "Vídeos curtos",
};
export const origemCurtoLabels: Record<OrigemCurto, string> = {
  original: "Gravado para vídeo curto",
  corte: "Corte de longo, podcast ou live",
  adaptacao: "Adaptação de conteúdo existente",
};
export const ganchoLabels: Record<Gancho, string> = {
  pronto: "Roteiro ou gancho pronto",
  topicos: "Tenho tópicos; o editor estrutura",
  editor: "O editor encontra ou cria o gancho",
};
export const repeticaoLabels: Record<Repeticao, string> = {
  unico: "Cada vídeo é único",
  serie: "Mesma série ou identidade",
  template: "Template padronizado",
};
export const legendaLabels: Record<Legenda, string> = {
  nenhuma: "Sem legenda",
  simples: "Legenda simples revisada",
  animada: "Legenda animada palavra a palavra",
};
export const cadenciaLabels: Record<CadenciaEntrega, string> = {
  "tudo-junto": "Tudo junto",
  semanal: "Entregas semanais",
  "ao-longo-do-mes": "Ao longo do mês",
};
export const extraCurtoLabels: Record<ExtraCurto, string> = {
  "capa-personalizada": "Capa personalizada",
  "roteiros-completos": "Roteiros completos",
  "versoes-adicionais": "Versões adicionais",
  "arquivos-editaveis": "Arquivos editáveis",
};
export const clienteCurtoLabels: Record<Cliente, string> = {
  "criador-comecando": "Criador começando",
  "canal-estabelecido": "Canal ou marca estabelecida",
  "empresa-comercial": "Empresa ou anúncio",
};
export const confiancaLabels: Record<
  EstimativaResult["confianca"]["nivel"],
  string
> = {
  alta: "Alta",
  media: "Média",
  baixa: "Baixa",
};

export const dificuldadeLabels: Record<
  NonNullable<EstimativaResult["dificuldade"]>["nivel"],
  string
> = {
  baixa: "Baixa",
  moderada: "Moderada",
  alta: "Alta",
  extrema: "Extrema",
};
export const cargaLabels: Record<
  NonNullable<EstimativaResult["cargaHoraria"]>["nivel"],
  string
> = {
  saudavel: "Carga saudável",
  apertada: "Carga apertada",
  urgente: "Carga urgente",
  emergencia: "Emergência / equipe",
};

export const formatCurrency = (value: number) =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  }).format(value);

export const formatHours = (value: number) =>
  `${value.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}h`;

export const formatDate = (value: string) =>
  new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  })
    .format(new Date(value))
    .replace(" de ", " ");

// Projetos salvos pelo motor antigo têm outro formato: descartar sem quebrar a tela.
// YouTube longo antigo e vídeos curtos novo convivem no mesmo JSON do Supabase.
export function isSavedProject(value: unknown): value is SavedProject {
  if (typeof value !== "object" || value === null) return false;
  const project = value as Partial<SavedProject>;
  const answers = project.answers as Partial<EstimativaInput> | undefined;
  const result = project.result as Partial<EstimativaResult> | undefined;
  const entradaValida =
    (answers?.categoria === "youtube-longform" &&
      typeof (answers as { duracaoMinutos?: unknown }).duracaoMinutos ===
        "number") ||
    (answers?.categoria === "videos-curtos" &&
      typeof (answers as { quantidadeVideos?: unknown }).quantidadeVideos ===
        "number" &&
      typeof (answers as { duracaoSegundos?: unknown }).duracaoSegundos ===
        "number");
  return (
    typeof project.id === "string" &&
    typeof project.title === "string" &&
    typeof project.createdAt === "string" &&
    entradaValida &&
    typeof result?.precos?.equilibrio === "number" &&
    typeof result?.horas?.central === "number" &&
    Array.isArray(result?.etapas)
  );
}

export function answersFromInput(input: EstimativaInput): WizardAnswers {
  if (input.categoria === "videos-curtos") {
    return {
      ...initialAnswers,
      categoria: input.categoria,
      origem: input.origem,
      quantidadeVideos: input.quantidadeVideos,
      duracaoSegundos: input.duracaoSegundos,
      material: input.material,
      gancho: input.gancho,
      repeticao: input.repeticao,
      legenda: input.legenda,
      broll: input.broll,
      motion: input.motion,
      identidadeVisual: input.identidadeVisual,
      cor: input.cor,
      audio: input.audio,
      revisoes: input.revisoes,
      cliente: input.cliente,
      cadenciaEntrega: input.cadenciaEntrega,
      extrasCurtos: input.extras,
      prazoDias: input.prazoDias,
    };
  }
  return {
    ...initialAnswers,
    categoria: input.categoria,
    duracaoMinutos: input.duracaoMinutos,
    material: input.material,
    volumeBruto: input.volumeBruto,
    roteiro: input.roteiro,
    broll: input.broll,
    motion: input.motion,
    identidadeVisual: input.identidadeVisual,
    cor: input.cor,
    audio: input.audio,
    revisoes: input.revisoes,
    cliente: input.cliente,
    extras: input.extras,
    prazoDias: input.prazoDias,
  };
}

export function resumoProjeto(project: SavedProject): string {
  const { answers, result } = project;
  if (answers.categoria === "videos-curtos") {
    return `${answers.quantidadeVideos} ${answers.quantidadeVideos === 1 ? "VÍDEO CURTO" : "VÍDEOS CURTOS"} · ${answers.duracaoSegundos}S · ≈ ${formatHours(result.horas.central)}`;
  }
  return `${answers.duracaoMinutos} MIN · YOUTUBE · ≈ ${formatHours(result.horas.central)}`;
}

// Escala tipográfica do preço conforme o comprimento formatado.
// Presença editorial máxima: ocupa quase toda a largura útil do card,
// com respiro seguro; valores longos encolhem só o necessário.
export function priceLengthClass(value: number) {
  const length = formatCurrency(value).length;
  if (length <= 6) return "preco-curto";
  if (length <= 8) return "preco-medio";
  if (length <= 9) return "preco-longo";
  if (length <= 10) return "preco-muito-longo";
  return "preco-extremo";
}
