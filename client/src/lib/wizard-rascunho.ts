// Rascunho local do wizard.
//
// Recarregar, fechar a aba ou voltar depois não pode apagar respostas sem a
// pessoa querer. Guardamos só o escopo da calculadora neste aparelho, por até
// 7 dias, sem conta, e-mail, senha ou qualquer segredo. O resultado guardado
// é conferido contra a entrada e recalculado na restauração pelo componente;
// aqui validamos forma, versão, validade e faixas antes de confiar no JSON.

import type { WizardAnswers } from "@/components/flui/flui-format";
import type { EstimativaInput, EstimativaResult } from "@/lib/pricing";

export const CHAVE_RASCUNHO_WIZARD = "flui-wizard-rascunho-v1";
export const VALIDADE_RASCUNHO_WIZARD_MS = 7 * 24 * 60 * 60 * 1000;

export type RascunhoWizard = {
  versao: 1;
  salvoEm: number;
  step: number;
  answers: WizardAnswers;
  lastInput: EstimativaInput | null;
  result: EstimativaResult | null;
};

const categorias = new Set(["youtube-longform", "videos-curtos"]);
const materiais = new Set(["organizado", "parcial", "desorganizado"]);
const volumes = new Set(["ate-3x", "3x-8x", "mais-8x", "nao-sei"]);
const roteiros = new Set(["fechado", "topicos", "sem-roteiro"]);
const brolls = new Set(["nenhum", "fornecido", "editor-busca"]);
const motions = new Set(["nenhum", "simples", "elaborado"]);
const identidades = new Set(["pronta-organizada", "pronta-desorganizada", "criar"]);
const audios = new Set(["basico", "moderado", "completo"]);
const cores = new Set(["nenhuma", "simples", "look"]);
const clientes = new Set([
  "criador-comecando",
  "canal-estabelecido",
  "empresa-comercial",
]);
const extras = new Set(["legendas", "thumbnail", "cortes-verticais"]);
const origens = new Set(["original", "corte", "adaptacao"]);
const ganchos = new Set(["pronto", "topicos", "editor"]);
const repeticoes = new Set(["unico", "serie", "template"]);
const legendas = new Set(["nenhuma", "simples", "animada"]);
const cadencias = new Set(["tudo-junto", "semanal", "ao-longo-do-mes"]);
const extrasCurtos = new Set([
  "capa-personalizada",
  "roteiros-completos",
  "versoes-adicionais",
  "arquivos-editaveis",
]);

function objeto(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function opcionalEnum(value: unknown, permitidos: Set<string>): boolean {
  return value === undefined || (typeof value === "string" && permitidos.has(value));
}

function opcionalNumero(
  value: unknown,
  min: number,
  max: number,
  inteiro = false,
): boolean {
  return (
    value === undefined ||
    (typeof value === "number" &&
      Number.isFinite(value) &&
      value >= min &&
      value <= max &&
      (!inteiro || Number.isInteger(value)))
  );
}

function listaEnum(value: unknown, permitidos: Set<string>): boolean {
  return (
    Array.isArray(value) &&
    value.length <= permitidos.size &&
    value.every((item) => typeof item === "string" && permitidos.has(item)) &&
    new Set(value).size === value.length
  );
}

export function respostasWizardValidas(value: unknown): value is WizardAnswers {
  if (!objeto(value)) return false;
  if (typeof value.categoria !== "string" || !categorias.has(value.categoria))
    return false;
  if (!opcionalNumero(value.duracaoMinutos, 1, 240)) return false;
  if (!opcionalEnum(value.origem, origens)) return false;
  if (!opcionalNumero(value.quantidadeVideos, 1, 60, true)) return false;
  if (!opcionalNumero(value.duracaoSegundos, 5, 180)) return false;
  if (!opcionalEnum(value.gancho, ganchos)) return false;
  if (!opcionalEnum(value.repeticao, repeticoes)) return false;
  if (!opcionalEnum(value.legenda, legendas)) return false;
  if (!opcionalEnum(value.cadenciaEntrega, cadencias)) return false;
  if (!listaEnum(value.extrasCurtos, extrasCurtos)) return false;
  if (!opcionalEnum(value.material, materiais)) return false;
  if (!opcionalEnum(value.volumeBruto, volumes)) return false;
  if (!opcionalEnum(value.roteiro, roteiros)) return false;
  if (!opcionalEnum(value.broll, brolls)) return false;
  if (!opcionalEnum(value.motion, motions)) return false;
  if (!opcionalEnum(value.identidadeVisual, identidades)) return false;
  if (!opcionalEnum(value.cor, cores)) return false;
  if (!opcionalEnum(value.audio, audios)) return false;
  if (
    value.revisoes !== undefined &&
    value.revisoes !== 1 &&
    value.revisoes !== 2 &&
    value.revisoes !== 3
  )
    return false;
  if (!opcionalEnum(value.cliente, clientes)) return false;
  if (!listaEnum(value.extras, extras)) return false;
  if (
    value.prazoDias !== undefined &&
    value.prazoDias !== null &&
    (typeof value.prazoDias !== "number" ||
      !Number.isFinite(value.prazoDias) ||
      value.prazoDias < 1 ||
      value.prazoDias > 3650)
  )
    return false;
  return true;
}

function entradaValida(value: unknown): value is EstimativaInput {
  if (!objeto(value) || typeof value.categoria !== "string") return false;
  const base =
    opcionalEnum(value.material, materiais) &&
    value.material !== undefined &&
    opcionalEnum(value.broll, brolls) &&
    value.broll !== undefined &&
    opcionalEnum(value.motion, motions) &&
    value.motion !== undefined &&
    opcionalEnum(value.identidadeVisual, identidades) &&
    opcionalEnum(value.audio, audios) &&
    value.audio !== undefined &&
    opcionalEnum(value.cor, cores) &&
    value.cor !== undefined &&
    (value.revisoes === 1 || value.revisoes === 2 || value.revisoes === 3) &&
    opcionalEnum(value.cliente, clientes) &&
    value.cliente !== undefined &&
    (value.prazoDias === null ||
      (typeof value.prazoDias === "number" &&
        Number.isFinite(value.prazoDias) &&
        value.prazoDias >= 1 &&
        value.prazoDias <= 3650));
  if (!base) return false;
  if (value.categoria === "youtube-longform") {
    return (
      opcionalNumero(value.duracaoMinutos, 1, 240) &&
      value.duracaoMinutos !== undefined &&
      opcionalEnum(value.volumeBruto, volumes) &&
      value.volumeBruto !== undefined &&
      opcionalEnum(value.roteiro, roteiros) &&
      value.roteiro !== undefined &&
      listaEnum(value.extras, extras)
    );
  }
  if (value.categoria === "videos-curtos") {
    return (
      opcionalEnum(value.origem, origens) &&
      value.origem !== undefined &&
      opcionalNumero(value.quantidadeVideos, 1, 60, true) &&
      value.quantidadeVideos !== undefined &&
      opcionalNumero(value.duracaoSegundos, 5, 180) &&
      value.duracaoSegundos !== undefined &&
      opcionalEnum(value.gancho, ganchos) &&
      value.gancho !== undefined &&
      opcionalEnum(value.repeticao, repeticoes) &&
      value.repeticao !== undefined &&
      opcionalEnum(value.legenda, legendas) &&
      value.legenda !== undefined &&
      opcionalEnum(value.cadenciaEntrega, cadencias) &&
      value.cadenciaEntrega !== undefined &&
      listaEnum(value.extras, extrasCurtos)
    );
  }
  return false;
}

function resultadoValido(value: unknown): value is EstimativaResult {
  if (!objeto(value) || !objeto(value.precos) || !objeto(value.horas))
    return false;
  return (
    typeof value.modeloVersao === "string" &&
    typeof value.configVersao === "string" &&
    typeof value.precos.economia === "number" &&
    Number.isFinite(value.precos.economia) &&
    typeof value.precos.equilibrio === "number" &&
    Number.isFinite(value.precos.equilibrio) &&
    typeof value.precos.experiencia === "number" &&
    Number.isFinite(value.precos.experiencia) &&
    typeof value.horas.central === "number" &&
    Number.isFinite(value.horas.central) &&
    Array.isArray(value.etapas) &&
    typeof value.explicacao === "string" &&
    Array.isArray(value.avisos)
  );
}

export function totalEtapas(categoria: WizardAnswers["categoria"]): number {
  return categoria === "videos-curtos" ? 6 : 7;
}

export function serializarRascunhoWizard(
  rascunho: Omit<RascunhoWizard, "versao" | "salvoEm">,
  agora: number = Date.now(),
): string {
  return JSON.stringify({ versao: 1, salvoEm: agora, ...rascunho });
}

export function lerRascunhoWizard(
  bruto: string | null,
  agora: number = Date.now(),
): RascunhoWizard | null {
  if (!bruto) return null;
  try {
    const parsed: unknown = JSON.parse(bruto);
    if (!objeto(parsed)) return null;
    if (parsed.versao !== 1) return null;
    if (typeof parsed.salvoEm !== "number" || !Number.isFinite(parsed.salvoEm))
      return null;
    // Relógio adiantado não cria rascunho eterno; validade curta é a regra.
    if (parsed.salvoEm > agora + 5 * 60 * 1000) return null;
    if (agora - parsed.salvoEm > VALIDADE_RASCUNHO_WIZARD_MS) return null;
    if (!respostasWizardValidas(parsed.answers)) return null;
    if (
      typeof parsed.step !== "number" ||
      !Number.isInteger(parsed.step) ||
      parsed.step < 0 ||
      parsed.step > 9
    )
      return null;
    const total = totalEtapas(parsed.answers.categoria);
    if (parsed.step > total && parsed.step !== 8 && parsed.step !== 9)
      return null;
    const lastInput = parsed.lastInput ?? null;
    const result = parsed.result ?? null;
    if (lastInput !== null && !entradaValida(lastInput)) return null;
    if (result !== null && !resultadoValido(result)) return null;
    if (lastInput && lastInput.categoria !== parsed.answers.categoria)
      return null;
    if (result && result.categoria && result.categoria !== parsed.answers.categoria)
      return null;
    // Resultado/processando sem entrada não é restaurável com segurança.
    if ((parsed.step === 8 || parsed.step === 9) && !lastInput) return null;
    if (parsed.step === 9 && !result) return null;
    return {
      versao: 1,
      salvoEm: parsed.salvoEm,
      step: parsed.step,
      answers: parsed.answers,
      lastInput,
      result,
    };
  } catch {
    return null;
  }
}

export function rascunhoTemProgresso(
  answers: WizardAnswers,
  step: number,
  initialAnswers: WizardAnswers,
): boolean {
  return step > 0 || JSON.stringify(answers) !== JSON.stringify(initialAnswers);
}
