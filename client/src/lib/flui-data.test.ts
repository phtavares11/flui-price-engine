import { describe, expect, it } from "vitest";
import { estimarPreco, type EstimativaInput, type EstimativaVideosCurtosInput } from "@/lib/pricing";
import { answersFromInput, isSavedProject, resumoProjeto } from "@/components/flui/flui-format";
import {
  mensagemErroAuth,
  normalizarTituloProjeto,
  sugestaoTituloProjeto,
  validarTituloProjeto,
  previasRecentes,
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

describe("compatibilidade com resultado salvo antigo (pré-v3)", () => {
  it("resultado sem dificuldade/cargaHoraria continua abrindo", () => {
    const { dificuldade, cargaHoraria, prazoSugerido, ...antigo } = result;
    const projetoAntigo = {
      ...local,
      result: { ...antigo, modeloVersao: "pricing-v2.0.0-beta" },
    } as SavedProject;
    expect(isSavedProject(projetoAntigo)).toBe(true);
    const saved = projectRowToSaved({
      id: "antigo-1",
      titulo: "Projeto antigo",
      entrada: input,
      resultado: projetoAntigo.result,
      modelo_versao: "pricing-v2.0.0-beta",
      criado_em: local.createdAt,
    });
    expect(saved.result.precos).toEqual(result.precos);
    expect(saved.result.dificuldade).toBeUndefined();
    expect(saved.result.cargaHoraria).toBeUndefined();
  });
});

describe("mapeamento projeto local → servidor", () => {
  it("preserva entrada, resultado e versão do modelo", () => {
    const insert = savedProjectToInsert("user-123", local);
    expect(insert.user_id).toBe("user-123");
    expect(insert.titulo).toBe("Vídeo do canal");
    expect(insert.entrada).toEqual(input);
    expect(insert.resultado).toEqual(result);
    expect(insert.modelo_versao).toBe(result.modeloVersao);
  });

  it("usa sugestão pelo escopo quando vazio, nunca 'Meu projeto' genérico", () => {
    expect(savedProjectToInsert("u", { ...local, title: "  " }).titulo).toBe("Vídeo longo · 12 min");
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

describe("nome do projeto", () => {
  const curtos: EstimativaVideosCurtosInput = {
    categoria: "videos-curtos",
    origem: "original",
    quantidadeVideos: 12,
    duracaoSegundos: 45,
    material: "organizado",
    gancho: "roteiro-pronto",
    repeticao: "serie",
    legenda: "animada",
    motion: "simples",
    broll: "fornecido",
    audio: "moderado",
    cor: "simples",
    revisoes: 1,
    cliente: "criador",
    cadenciaEntrega: "semanal",
    prazoDias: null,
    extras: [],
  };

  it("sugere nome pelo escopo em cada categoria", () => {
    expect(sugestaoTituloProjeto(input)).toBe("Vídeo longo · 12 min");
    expect(sugestaoTituloProjeto(curtos)).toBe("Pacote de 12 vídeos curtos");
    expect(sugestaoTituloProjeto({ ...curtos, quantidadeVideos: 1 })).toBe("Vídeo curto · 45s");
  });

  it("numera a sugestão para nunca repetir nome indistinguível", () => {
    expect(sugestaoTituloProjeto(input, ["Vídeo longo · 12 min"])).toBe("Vídeo longo · 12 min 2");
    expect(
      sugestaoTituloProjeto(input, ["vídeo longo · 12 min", "Vídeo longo · 12 min 2"]),
    ).toBe("Vídeo longo · 12 min 3");
  });

  it("normaliza espaços, limita tamanho e usa fallback se vazio", () => {
    expect(normalizarTituloProjeto("  Vídeo   do  canal ", "x")).toBe("Vídeo do canal");
    expect(normalizarTituloProjeto("   ", "Vídeo longo · 12 min")).toBe("Vídeo longo · 12 min");
    expect(normalizarTituloProjeto("a".repeat(120), "x")).toHaveLength(80);
  });

  it("renomear exige nome não vazio e dentro do limite", () => {
    expect(validarTituloProjeto("")).not.toBe("");
    expect(validarTituloProjeto("   ")).not.toBe("");
    expect(validarTituloProjeto("a".repeat(81))).not.toBe("");
    expect(validarTituloProjeto("Episódio especial")).toBe("");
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

describe("prévias recentes dos cards da conta", () => {
  const itens = [
    { id: "a", data: "2026-12-10T12:00:00.000Z" },
    { id: "b", data: "2026-12-17T12:00:00.000Z" },
    { id: "c", data: "2026-12-12T12:00:00.000Z" },
    { id: "d", data: "2026-12-15T12:00:00.000Z" },
  ];

  it("ordena do mais recente e limita a três por padrão", () => {
    expect(previasRecentes(itens, (item) => item.data).map((item) => item.id)).toEqual([
      "b",
      "d",
      "c",
    ]);
  });

  it("não muta a lista original e aceita lista vazia", () => {
    previasRecentes(itens, (item) => item.data);
    expect(itens.map((item) => item.id)).toEqual(["a", "b", "c", "d"]);
    expect(previasRecentes([], (item: { data: string }) => item.data)).toEqual([]);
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
const inputCurtos: EstimativaVideosCurtosInput = {
  categoria: "videos-curtos",
  origem: "original",
  quantidadeVideos: 12,
  duracaoSegundos: 45,
  material: "parcial",
  gancho: "topicos",
  repeticao: "template",
  legenda: "animada",
  broll: "fornecido",
  motion: "simples",
  cor: "simples",
  audio: "moderado",
  revisoes: 2,
  cliente: "canal-estabelecido",
  cadenciaEntrega: "ao-longo-do-mes",
  prazoDias: null,
  extras: ["capa-personalizada"],
};

describe("compatibilidade de projetos salvos", () => {
  it("mantém YouTube longo antigo e aceita vídeos curtos no mesmo JSON", () => {
    const resultadoCurtos = estimarPreco(inputCurtos);
    const projetoCurtos: SavedProject = {
      id: "curtos-1",
      title: "Pacote de Reels",
      answers: inputCurtos,
      result: resultadoCurtos,
      createdAt: "2026-12-21T12:00:00.000Z",
    };

    expect(isSavedProject(local)).toBe(true);
    expect(isSavedProject(projetoCurtos)).toBe(true);
    expect(savedProjectToInsert("user-123", projetoCurtos).entrada).toEqual(
      inputCurtos
    );
    expect(answersFromInput(inputCurtos).extrasCurtos).toEqual([
      "capa-personalizada",
    ]);
    // null é a escolha consciente "não sei/sem prazo"; não pode voltar
    // como undefined ("ainda não escolheu") ao reabrir/ajustar o projeto.
    expect(answersFromInput(inputCurtos).prazoDias).toBeNull();
    expect(
      answersFromInput({ ...inputCurtos, prazoDias: 7 }).prazoDias
    ).toBe(7);
    expect(resultadoCurtos.prazoSugerido?.dias).toBe(30);
    const { prazoSugerido: _semSugestao, ...resultadoAntigo } = resultadoCurtos;
    expect(
      isSavedProject({ ...projetoCurtos, result: resultadoAntigo })
    ).toBe(true);
    expect(resumoProjeto(projetoCurtos)).toContain("12 VÍDEOS CURTOS");
    expect(resumoProjeto(local)).toContain("YOUTUBE");
  });
});
