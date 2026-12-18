import { describe, expect, it } from "vitest";
import { estimarPreco, type EstimativaInput } from "@/lib/pricing";
import {
  mensagemErroAuth,
  projectRowToSaved,
  reportRowToSaved,
  savedProjectToInsert,
  validarCadastro,
  validarWaitlist,
  type SavedProject,
} from "./flui-data";

const input: EstimativaInput = {
  categoria: "youtube-longform",
  duracaoMinutos: 12,
  material: "parcial",
  volumeBruto: "3x-8x",
  roteiro: "topicos",
  broll: "fornecido",
  motion: "simples",
  cor: "simples",
  audio: "moderado",
  revisoes: 2,
  cliente: "canal-estabelecido",
  prazoDias: null,
  extras: [],
};

const result = estimarPreco(input);

const local: SavedProject = {
  id: "local-1",
  title: "Vídeo do canal",
  answers: input,
  result,
  createdAt: "2026-12-17T12:00:00.000Z",
};

describe("mapeamento projeto local → servidor", () => {
  it("preserva entrada, resultado e versão do modelo", () => {
    const insert = savedProjectToInsert("user-123", local);
    expect(insert.user_id).toBe("user-123");
    expect(insert.titulo).toBe("Vídeo do canal");
    expect(insert.entrada).toEqual(input);
    expect(insert.resultado).toEqual(result);
    expect(insert.modelo_versao).toBe(result.modeloVersao);
  });

  it("usa título padrão quando vazio", () => {
    expect(savedProjectToInsert("u", { ...local, title: "  " }).titulo).toBe("Meu projeto");
  });

  it("converte linha do banco de volta para a tela", () => {
    const saved = projectRowToSaved({
      id: "abc",
      titulo: "Vídeo do canal",
      entrada: input,
      resultado: result,
      modelo_versao: result.modeloVersao,
      criado_em: "2026-12-17T12:00:00.000Z",
    });
    expect(saved.id).toBe("abc");
    expect(saved.title).toBe("Vídeo do canal");
    expect(saved.answers).toEqual(input);
    expect(saved.result.precos.equilibrio).toBe(result.precos.equilibrio);
  });
});

describe("mapeamento de relato", () => {
  it("converte preço numérico em string e comentário nulo", () => {
    const report = reportRowToSaved({
      id: "r1",
      preco_real: "450.00",
      comentario: null,
      modelo_versao: result.modeloVersao,
      criado_em: "2026-12-17T12:00:00.000Z",
    });
    expect(report.precoReal).toBe(450);
    expect(report.comentario).toBe("");
  });
});

describe("consentimento LGPD", () => {
  it("cadastro exige consentimento explícito", () => {
    expect(
      validarCadastro({ email: "a@b.com", senha: "123456", consentimento: false }),
    ).toMatch(/Política de Privacidade/);
    expect(validarCadastro({ email: "a@b.com", senha: "123456", consentimento: true })).toBe("");
  });

  it("cadastro valida e-mail e senha curta", () => {
    expect(validarCadastro({ email: "invalido", senha: "123456", consentimento: true })).toMatch(
      /e-mail válido/,
    );
    expect(validarCadastro({ email: "a@b.com", senha: "123", consentimento: true })).toMatch(
      /6 caracteres/,
    );
  });

  it("waitlist exige consentimento", () => {
    expect(validarWaitlist({ email: "a@b.com", consentimento: false })).toMatch(
      /Política de Privacidade/,
    );
    expect(validarWaitlist({ email: "a@b.com", consentimento: true })).toBe("");
  });
});

describe("mensagens de erro de autenticação", () => {
  it("traduz os erros comuns sem vazar detalhes", () => {
    expect(mensagemErroAuth({ message: "Invalid login credentials" })).toMatch(/não conferem/);
    expect(mensagemErroAuth({ message: "Email not confirmed" })).toMatch(/confirmar/);
    expect(mensagemErroAuth({ message: "User already registered" })).toMatch(/já tem conta/);
    expect(mensagemErroAuth({ message: "qualquer outra coisa" })).toMatch(/Tente novamente/);
    expect(mensagemErroAuth(null)).toMatch(/Tente novamente/);
  });
});
