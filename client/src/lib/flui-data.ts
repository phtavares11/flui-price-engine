// Camada de dados da conta FLUI (Fase B).
//
// Mapeadores puros (testáveis sem rede) entre o formato da tela e as linhas
// do banco, mais as chamadas ao Supabase. A calculadora não depende disto:
// estimar é livre, login só serve para salvar projetos e relatar preços.

import type { EstimativaInput, EstimativaResult } from "@/lib/pricing";
import { supabase } from "@/lib/supabase";

export type Papel = "contratante" | "prestador";

export type OrigemWaitlist = "lista" | "cadastro" | "conta" | "logado";

export type WaitlistEstado = {
  email: string;
  papel: Papel;
  criadoEm: string;
  origem: OrigemWaitlist;
  resultado: "criado" | "vinculado" | "ja_vinculado" | "atualizado" | "conflito";
};

export type Profile = {
  nome: string | null;
  papel: Papel | null;
  consentimentoEm: string | null;
};

export type SavedProject = {
  id: string;
  title: string;
  answers: EstimativaInput;
  result: EstimativaResult;
  createdAt: string;
};

export type SavedReport = {
  id: string;
  precoReal: number;
  comentario: string;
  modeloVersao: string;
  criadoEm: string;
};

type ProjectRow = {
  id: string;
  titulo: string;
  entrada: EstimativaInput;
  resultado: EstimativaResult;
  modelo_versao: string;
  criado_em: string;
};

type ReportRow = {
  id: string;
  preco_real: number | string;
  comentario: string | null;
  modelo_versao: string;
  criado_em: string;
};

export function projectRowToSaved(row: ProjectRow): SavedProject {
  return {
    id: row.id,
    title: row.titulo,
    answers: row.entrada,
    result: row.resultado,
    createdAt: row.criado_em,
  };
}

// Nome do projeto: editável pela pessoa, com sugestão útil por categoria.
// Nunca vários "Meu projeto" indistinguíveis: a sugestão descreve o escopo
// e ganha número quando já existe um projeto com o mesmo nome.
export const TITULO_PROJETO_MAX = 80;

export function normalizarTituloProjeto(titulo: string, fallback: string): string {
  const limpo = titulo.trim().replace(/\s+/g, " ").slice(0, TITULO_PROJETO_MAX).trim();
  return limpo || fallback;
}

export function sugestaoTituloProjeto(
  answers: EstimativaInput,
  titulosExistentes: string[] = [],
): string {
  const base =
    answers.categoria === "videos-curtos"
      ? answers.quantidadeVideos > 1
        ? `Pacote de ${answers.quantidadeVideos} vídeos curtos`
        : `Vídeo curto · ${answers.duracaoSegundos}s`
      : `Vídeo longo · ${answers.duracaoMinutos} min`;
  const existentes = new Set(titulosExistentes.map((t) => t.trim().toLowerCase()));
  if (!existentes.has(base.toLowerCase())) return base;
  for (let n = 2; ; n += 1) {
    const candidato = `${base} ${n}`;
    if (!existentes.has(candidato.toLowerCase())) return candidato;
  }
}

export function validarTituloProjeto(titulo: string): string {
  if (!titulo.trim()) return "Dê um nome ao projeto para saber qual é qual depois.";
  if (titulo.trim().length > TITULO_PROJETO_MAX)
    return `O nome pode ter até ${TITULO_PROJETO_MAX} caracteres.`;
  return "";
}

export function savedProjectToInsert(userId: string, project: SavedProject) {
  return {
    user_id: userId,
    titulo: normalizarTituloProjeto(project.title, sugestaoTituloProjeto(project.answers)),
    entrada: project.answers,
    resultado: project.result,
    modelo_versao: project.result.modeloVersao,
  };
}

export function reportRowToSaved(row: ReportRow): SavedReport {
  return {
    id: row.id,
    precoReal: Number(row.preco_real),
    comentario: row.comentario ?? "",
    modeloVersao: row.modelo_versao,
    criadoEm: row.criado_em,
  };
}

// Prévia dos cards-pasta da página /conta: os itens mais recentes primeiro,
// no máximo `limite`, sem mutar a lista original.
export function previasRecentes<T>(
  items: T[],
  dataDe: (item: T) => string,
  limite = 3,
): T[] {
  return [...items]
    .sort((a, b) => new Date(dataDe(b)).getTime() - new Date(dataDe(a)).getTime())
    .slice(0, Math.max(0, limite));
}

export function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

// Consentimento LGPD: sem aceite explícito, não cadastra.
export function validarCadastro(input: {
  email: string;
  senha: string;
  consentimento: boolean;
}): string {
  if (!isValidEmail(input.email)) return "Digite um e-mail válido para continuar.";
  if (input.senha.length < 6) return "A senha precisa ter pelo menos 6 caracteres.";
  if (!input.consentimento)
    return "Para criar a conta, é preciso aceitar o uso dos seus dados conforme a Política de Privacidade.";
  return "";
}

export function validarWaitlist(input: { email: string; consentimento: boolean }): string {
  if (!isValidEmail(input.email)) return "Digite um e-mail válido.";
  if (!input.consentimento)
    return "Para entrar na lista, é preciso aceitar o uso do seu e-mail conforme a Política de Privacidade.";
  return "";
}

// Contador público: falha de leitura nunca vira "00" falso.
export function formatarContadorWaitlist(count: number | null): string {
  return count === null ? "—" : count.toString().padStart(2, "0");
}

// Opt-in da lista no cadastro: metadados só quando a pessoa marca a caixa.
// Sem marcar, nenhum aceite da lista é inventado.
export function metadadosWaitlistCadastro(input: {
  aceitou: boolean;
  papel: Papel;
  consentimentoEm: string;
}): Record<string, string | boolean> {
  if (!input.aceitou) return {};
  return {
    waitlist_optin: true,
    waitlist_papel: input.papel,
    waitlist_consentimento_em: input.consentimentoEm,
  };
}

// Migração do PR #20 ainda não aplicada no Supabase: a interface degrada com
// honestidade em vez de fingir estado da lista.
export function isErroMigracaoWaitlist(error: unknown): boolean {
  const e = error as { code?: string; message?: string } | null | undefined;
  const code = e?.code ?? "";
  const message = (e?.message ?? "").toLowerCase();
  return (
    ["PGRST202", "PGRST204", "42883", "42P01", "42703"].includes(code) ||
    message.includes("sincronizar_minha_waitlist") ||
    message.includes("minha_waitlist") ||
    message.includes("entrar_lista_logado") ||
    message.includes("could not find the function") ||
    message.includes("column waitlist.origem") ||
    message.includes("'origem' column")
  );
}

type WaitlistRow = {
  email: string;
  papel: Papel;
  criado_em: string | null;
  origem: OrigemWaitlist;
  resultado: WaitlistEstado["resultado"];
};

export function waitlistRowToEstado(row: WaitlistRow): WaitlistEstado {
  return {
    email: row.email,
    papel: row.papel,
    criadoEm: row.criado_em ?? "",
    origem: row.origem,
    resultado: row.resultado,
  };
}

function primeiraWaitlist(data: unknown): WaitlistEstado | null {
  const rows = Array.isArray(data) ? (data as WaitlistRow[]) : [];
  return rows[0] ? waitlistRowToEstado(rows[0]) : null;
}

// Mensagens amigáveis, sem vazar detalhes internos do provedor.
export function mensagemErroAuth(error: { message?: string } | null | undefined): string {
  const message = (error?.message ?? "").toLowerCase();
  if (message.includes("invalid login credentials"))
    return "E-mail ou senha não conferem. Confira e tente de novo.";
  if (message.includes("email not confirmed"))
    return "Falta confirmar seu e-mail. Abra a mensagem que enviamos e clique no link.";
  if (message.includes("already registered") || message.includes("already been registered"))
    return "Esse e-mail já tem conta. Tente entrar em vez de cadastrar.";
  if (message.includes("rate limit") || message.includes("too many"))
    return "Muitas tentativas em pouco tempo. Espere alguns minutos e tente de novo.";
  if (message.includes("password"))
    return "A senha não atende aos requisitos. Use pelo menos 6 caracteres.";
  return "Não foi possível concluir agora. Tente novamente em instantes.";
}

function requireSupabase() {
  if (!supabase) throw new Error("supabase-nao-configurado");
  return supabase;
}

export async function garantirProfile(
  userId: string,
  dados: { nome?: string; papel?: Papel; consentimentoEm?: string },
) {
  const client = requireSupabase();
  const { error } = await client.from("profiles").upsert(
    {
      id: userId,
      nome: dados.nome?.trim() || null,
      papel: dados.papel ?? null,
      consentimento_em: dados.consentimentoEm ?? null,
    },
    { onConflict: "id", ignoreDuplicates: false },
  );
  if (error) throw error;
}

export async function listarProjetos(): Promise<SavedProject[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from("projects")
    .select("id, titulo, entrada, resultado, modelo_versao, criado_em")
    .order("criado_em", { ascending: false });
  if (error) throw error;
  return (data as ProjectRow[]).map(projectRowToSaved);
}

export async function salvarProjeto(
  userId: string,
  titulo: string,
  answers: EstimativaInput,
  result: EstimativaResult,
): Promise<SavedProject> {
  const client = requireSupabase();
  const { data, error } = await client
    .from("projects")
    .insert({
      user_id: userId,
      titulo: normalizarTituloProjeto(titulo, sugestaoTituloProjeto(answers)),
      entrada: answers,
      resultado: result,
      modelo_versao: result.modeloVersao,
    })
    .select("id, titulo, entrada, resultado, modelo_versao, criado_em")
    .single();
  if (error) throw error;
  return projectRowToSaved(data as ProjectRow);
}

// Renomear usa a coluna titulo existente; a RLS "projects: dono edita"
// garante que só o dono altera o próprio projeto.
export async function renomearProjeto(id: string, titulo: string): Promise<SavedProject> {
  const erro = validarTituloProjeto(titulo);
  if (erro) throw new Error(erro);
  const client = requireSupabase();
  const { data, error } = await client
    .from("projects")
    .update({ titulo: normalizarTituloProjeto(titulo, titulo.trim()) })
    .eq("id", id)
    .select("id, titulo, entrada, resultado, modelo_versao, criado_em")
    .single();
  if (error) throw error;
  return projectRowToSaved(data as ProjectRow);
}

export async function excluirProjeto(id: string) {
  const client = requireSupabase();
  const { error } = await client.from("projects").delete().eq("id", id);
  if (error) throw error;
}

export async function migrarProjetosLocais(
  userId: string,
  locais: SavedProject[],
): Promise<SavedProject[]> {
  if (locais.length === 0) return [];
  const client = requireSupabase();
  const { data, error } = await client
    .from("projects")
    .insert(locais.map((project) => savedProjectToInsert(userId, project)))
    .select("id, titulo, entrada, resultado, modelo_versao, criado_em");
  if (error) throw error;
  return (data as ProjectRow[]).map(projectRowToSaved);
}

export async function listarRelatos(): Promise<SavedReport[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from("reports")
    .select("id, preco_real, comentario, modelo_versao, criado_em")
    .order("criado_em", { ascending: false });
  if (error) throw error;
  return (data as ReportRow[]).map(reportRowToSaved);
}

export async function enviarRelato(
  userId: string,
  input: {
    precoReal: number;
    comentario: string;
    answers: EstimativaInput;
    result: EstimativaResult;
  },
): Promise<SavedReport> {
  const client = requireSupabase();
  const { data, error } = await client
    .from("reports")
    .insert({
      user_id: userId,
      preco_real: input.precoReal,
      comentario: input.comentario.trim() || null,
      entrada: input.answers,
      resultado: input.result,
      modelo_versao: input.result.modeloVersao,
    })
    .select("id, preco_real, comentario, modelo_versao, criado_em")
    .single();
  if (error) throw error;
  return reportRowToSaved(data as ReportRow);
}

export async function entrarWaitlist(
  email: string,
  papel: Papel,
): Promise<"ok" | "duplicado"> {
  const client = requireSupabase();
  const base = {
    email: email.trim().toLowerCase(),
    papel,
    consentimento_em: new Date().toISOString(),
  };
  let { error } = await client.from("waitlist").insert({ ...base, origem: "lista" });
  // Prévia antes da migração: coluna origem ainda não existe em produção.
  if (error && isErroMigracaoWaitlist(error)) {
    ({ error } = await client.from("waitlist").insert(base));
  }
  if (!error) return "ok";
  // 23505 = violação de unicidade: e-mail já está na lista.
  if ((error as { code?: string }).code === "23505") return "duplicado";
  throw error;
}

// Funções autenticadas estreitas: nenhuma aceita e-mail como parâmetro.
export async function sincronizarMinhaWaitlist(): Promise<WaitlistEstado | null> {
  const client = requireSupabase();
  const { data, error } = await client.rpc("sincronizar_minha_waitlist");
  if (error) throw error;
  return primeiraWaitlist(data);
}

export async function buscarMinhaWaitlist(): Promise<WaitlistEstado | null> {
  const client = requireSupabase();
  const { data, error } = await client.rpc("minha_waitlist");
  if (error) throw error;
  return primeiraWaitlist(data);
}

export async function entrarWaitlistLogado(
  papel: Papel,
  origem: Exclude<OrigemWaitlist, "lista"> = "logado",
): Promise<WaitlistEstado | null> {
  const client = requireSupabase();
  const { data, error } = await client.rpc("entrar_lista_logado", {
    p_papel: papel,
    p_consentimento_em: new Date().toISOString(),
    p_origem: origem,
  });
  if (error) throw error;
  return primeiraWaitlist(data);
}

export async function trocarPapelWaitlist(papel: Papel): Promise<WaitlistEstado | null> {
  const client = requireSupabase();
  const { data, error } = await client.rpc("trocar_papel_lista", { p_papel: papel });
  if (error) throw error;
  return primeiraWaitlist(data);
}

export async function sairWaitlist(): Promise<boolean> {
  const client = requireSupabase();
  const { data, error } = await client.rpc("sair_da_lista");
  if (error) throw error;
  return data === true;
}

// Exclusão de dados do usuário (LGPD). Apaga projetos, relatos e profile via
// RLS e encerra a sessão. A conta de autenticação em si só pode ser removida
// com a chave secreta — passo manual no painel, documentado na privacidade.
export async function apagarMeusDados(userId: string, sairDaLista = false) {
  const client = requireSupabase();
  // Escolha separada e expressa: só sai da lista se a pessoa marcou a caixa.
  if (sairDaLista) await sairWaitlist();
  const reports = await client.from("reports").delete().eq("user_id", userId);
  if (reports.error) throw reports.error;
  const projects = await client.from("projects").delete().eq("user_id", userId);
  if (projects.error) throw projects.error;
  const profile = await client.from("profiles").delete().eq("id", userId);
  if (profile.error) throw profile.error;
  await client.auth.signOut();
}

// Dados do perfil para a página /conta. Retorna null se ainda não houver
// linha de profile (a tela cai para nome/papel dos metadados do cadastro).
export async function buscarProfile(userId: string): Promise<Profile | null> {
  const client = requireSupabase();
  const { data, error } = await client
    .from("profiles")
    .select("nome, papel, consentimento_em")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return {
    nome: data.nome ?? null,
    papel: (data.papel as Papel | null) ?? null,
    consentimentoEm: data.consentimento_em ?? null,
  };
}
