// Ação pendente pós-login (Fase C).
//
// Se a pessoa clica em "Salvar projeto" ou "Enviar relato" sem conta, a
// estimativa não pode se perder no caminho do cadastro — nem quando o
// cadastro exige confirmar o e-mail e entrar depois, possivelmente em
// outra aba. Guardamos a intenção na sessão do navegador e concluímos a
// ação assim que a conta entra, antes de cair em /conta.

import type { EstimativaInput, EstimativaResult } from "@/lib/pricing";

export type AcaoPendente =
  | {
      tipo: "salvar";
      titulo: string;
      answers: EstimativaInput;
      result: EstimativaResult;
      criadoEm: number;
    }
  | {
      tipo: "relatar";
      precoReal: number;
      comentario: string;
      answers: EstimativaInput;
      result: EstimativaResult;
      criadoEm: number;
    };

export const CHAVE_ACAO_PENDENTE = "flui-acao-pendente";

// Uma intenção velha demais não deve ressuscitar num login futuro.
export const VALIDADE_ACAO_PENDENTE_MS = 7 * 24 * 60 * 60 * 1000;

export function serializarAcaoPendente(acao: AcaoPendente): string {
  return JSON.stringify(acao);
}

export function lerAcaoPendente(
  bruto: string | null,
  agora: number = Date.now(),
): AcaoPendente | null {
  if (!bruto) return null;
  try {
    const parsed = JSON.parse(bruto) as Partial<AcaoPendente>;
    if (typeof parsed.criadoEm !== "number") return null;
    if (agora - parsed.criadoEm > VALIDADE_ACAO_PENDENTE_MS) return null;
    if (!parsed.answers || !parsed.result) return null;
    if (parsed.tipo === "salvar" && typeof parsed.titulo === "string")
      return parsed as AcaoPendente;
    if (
      parsed.tipo === "relatar" &&
      typeof parsed.precoReal === "number" &&
      parsed.precoReal > 0 &&
      typeof parsed.comentario === "string"
    )
      return parsed as AcaoPendente;
    return null;
  } catch {
    return null;
  }
}
