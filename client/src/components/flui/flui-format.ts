// Rótulos, formatação e imagens compartilhados entre landing, calculadora
// e área do usuário (Fase C). Nenhuma regra de preço mora aqui — o motor
// continua em client/src/lib/pricing.

import type {
  Audio,
  Broll,
  Cliente,
  Cor,
  EstimativaInput,
  EstimativaResult,
  Extra,
  Material,
  Motion,
  Roteiro,
  VolumeBruto,
} from "@/lib/pricing";
import type { SavedProject } from "@/lib/flui-data";

export type WizardAnswers = {
  duracaoMinutos?: number;
  material?: Material;
  volumeBruto?: VolumeBruto;
  roteiro?: Roteiro;
  broll?: Broll;
  motion?: Motion;
  cor?: Cor;
  audio?: Audio;
  revisoes: 1 | 2 | 3;
  cliente?: Cliente;
  extras: Extra[];
  // undefined = ainda não escolheu; null = sem prazo definido (escolha consciente).
  prazoDias?: number | null;
};

export const HERO_IMAGE = "/images/flui-hero.webp";
export const LOGO_IMAGE = "/images/flui-logo.png";

export const initialAnswers: WizardAnswers = { revisoes: 2, extras: [] };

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
export const confiancaLabels: Record<EstimativaResult["confianca"]["nivel"], string> = {
  alta: "Alta",
  media: "Média",
  baixa: "Baixa",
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
  new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", year: "numeric" })
    .format(new Date(value))
    .replace(" de ", " ");

// Projetos salvos pelo motor antigo têm outro formato: descartar sem quebrar a tela.
export function isSavedProject(value: unknown): value is SavedProject {
  if (typeof value !== "object" || value === null) return false;
  const project = value as Partial<SavedProject>;
  const answers = project.answers as Partial<EstimativaInput> | undefined;
  const result = project.result as Partial<EstimativaResult> | undefined;
  return (
    typeof project.id === "string" &&
    typeof project.title === "string" &&
    typeof project.createdAt === "string" &&
    answers?.categoria === "youtube-longform" &&
    typeof answers.duracaoMinutos === "number" &&
    typeof result?.precos?.equilibrio === "number" &&
    typeof result?.horas?.central === "number" &&
    Array.isArray(result?.etapas)
  );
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
