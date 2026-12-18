import { describe, expect, it } from "vitest";
import { estimarPreco, type EstimativaInput } from "@/lib/pricing";
import {
  lerAcaoPendente,
  serializarAcaoPendente,
  VALIDADE_ACAO_PENDENTE_MS,
  type AcaoPendente,
} from "./acao-pendente";
import {
  destinoPosLogin,
  itensMenu,
  paginaEhPrivada,
  rotaAncoraAntiga,
} from "./navegacao";

describe("itens do menu preservado", () => {
  it("visitante vê início, calculadora e lista de espera", () => {
    const itens = itensMenu(false, "inicio");
    expect(itens.map((item) => item.rotulo)).toEqual([
      "Início",
      "Calculadora",
      "Lista de espera",
    ]);
    expect(itens[1].destino).toEqual({ tipo: "ancora", id: "calculadora" });
  });

  it("logado vê calculadora própria, projetos, relatos e conta", () => {
    const itens = itensMenu(true, "inicio");
    expect(itens.map((item) => item.rotulo)).toEqual([
      "Início",
      "Calculadora",
      "Meus projetos",
      "Meus relatos",
      "Minha conta",
    ]);
    expect(itens[1].destino).toEqual({ tipo: "rota", href: "/calcular" });
    expect(itens[2].destino).toEqual({ tipo: "rota", href: "/projetos" });
  });

  it("visitante fora da home volta para as âncoras da landing", () => {
    const itens = itensMenu(false, "projetos");
    expect(itens[1].destino).toEqual({ tipo: "rota", href: "/#calculadora" });
    expect(itens[2].destino).toEqual({ tipo: "rota", href: "/#waitlist" });
  });
});

describe("destino pós-login e âncoras antigas", () => {
  it("entrar na conta cai sempre em /conta", () => {
    expect(destinoPosLogin()).toBe("/conta");
  });

  it("âncoras da landing antiga apontam para as páginas novas", () => {
    expect(rotaAncoraAntiga("#projetos")).toBe("/projetos");
    expect(rotaAncoraAntiga("#relatos")).toBe("/relatos");
    expect(rotaAncoraAntiga("#minha-conta")).toBe("/conta");
    expect(rotaAncoraAntiga("#calculadora")).toBeNull();
  });

  it("só projetos, relatos e conta são privadas", () => {
    expect(paginaEhPrivada("projetos")).toBe(true);
    expect(paginaEhPrivada("relatos")).toBe(true);
    expect(paginaEhPrivada("conta")).toBe(true);
    expect(paginaEhPrivada("inicio")).toBe(false);
    expect(paginaEhPrivada("calcular")).toBe(false);
  });
});

describe("ação pendente pós-login", () => {
  const answers: EstimativaInput = {
    categoria: "youtube-longform",
    duracaoMinutos: 12,
    material: "parcial",
    volumeBruto: "3x-8x",
    roteiro: "topicos",
    broll: "fornecido",
    motion: "simples",
    audio: "moderado",
    cor: "simples",
    revisoes: 2,
    cliente: "canal-estabelecido",
    prazoDias: null,
    extras: [],
  };
  const acao: AcaoPendente = {
    tipo: "salvar",
    titulo: "Vídeo do canal",
    answers,
    result: estimarPreco(answers),
    criadoEm: 1_000_000,
  };

  it("sobrevive à ida e volta da sessão do navegador", () => {
    const lida = lerAcaoPendente(serializarAcaoPendente(acao), acao.criadoEm + 1000);
    expect(lida?.tipo).toBe("salvar");
    if (lida?.tipo === "salvar") expect(lida.titulo).toBe("Vídeo do canal");
  });

  it("expira e rejeita conteúdo inválido", () => {
    expect(
      lerAcaoPendente(
        serializarAcaoPendente(acao),
        acao.criadoEm + VALIDADE_ACAO_PENDENTE_MS + 1,
      ),
    ).toBeNull();
    expect(lerAcaoPendente("não é json")).toBeNull();
    expect(lerAcaoPendente(null)).toBeNull();
  });
});
