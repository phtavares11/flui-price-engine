import { describe, expect, it } from "vitest";
import { initialAnswers, type WizardAnswers } from "@/components/flui/flui-format";
import { estimarPreco, type EstimativaInput } from "@/lib/pricing";
import {
  VALIDADE_RASCUNHO_WIZARD_MS,
  lerRascunhoWizard,
  rascunhoTemProgresso,
  serializarRascunhoWizard,
} from "./wizard-rascunho";

const agora = 1_800_000_000_000;

const answersLongo: WizardAnswers = {
  ...initialAnswers,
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
  extras: ["thumbnail"],
  prazoDias: null,
};

const inputLongo: EstimativaInput = {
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
  extras: ["thumbnail"],
};

describe("rascunho local do wizard", () => {
  it("restaura etapa e respostas no meio do fluxo", () => {
    const bruto = serializarRascunhoWizard(
      { step: 4, answers: answersLongo, lastInput: null, result: null },
      agora,
    );
    const lido = lerRascunhoWizard(bruto, agora + 60_000);
    expect(lido?.step).toBe(4);
    expect(lido?.answers).toEqual(answersLongo);
    expect(lido?.answers.prazoDias).toBeNull();
  });

  it("restaura vídeos curtos e resultado com entrada", () => {
    const answers: WizardAnswers = {
      ...initialAnswers,
      categoria: "videos-curtos",
      origem: "corte",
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
      cadenciaEntrega: "semanal",
      prazoDias: 10,
      extrasCurtos: ["capa-personalizada"],
    };
    const input: EstimativaInput = {
      categoria: "videos-curtos",
      origem: "corte",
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
      cadenciaEntrega: "semanal",
      prazoDias: 10,
      extras: ["capa-personalizada"],
    };
    const result = estimarPreco(input);
    const lido = lerRascunhoWizard(
      serializarRascunhoWizard(
        { step: 9, answers, lastInput: input, result },
        agora,
      ),
      agora,
    );
    expect(lido?.step).toBe(9);
    expect(lido?.lastInput).toEqual(input);
    expect(lido?.result?.precos.equilibrio).toBe(result.precos.equilibrio);
  });

  it("expira depois de 7 dias e não aceita relógio futuro distante", () => {
    const bruto = serializarRascunhoWizard(
      { step: 2, answers: answersLongo, lastInput: null, result: null },
      agora,
    );
    expect(
      lerRascunhoWizard(bruto, agora + VALIDADE_RASCUNHO_WIZARD_MS),
    ).not.toBeNull();
    expect(
      lerRascunhoWizard(bruto, agora + VALIDADE_RASCUNHO_WIZARD_MS + 1),
    ).toBeNull();
    expect(lerRascunhoWizard(bruto, agora - 10 * 60 * 1000)).toBeNull();
  });

  it("descarta JSON inválido, versão antiga e respostas fora do contrato", () => {
    expect(lerRascunhoWizard("{quebrado", agora)).toBeNull();
    expect(
      lerRascunhoWizard(
        JSON.stringify({
          versao: 0,
          salvoEm: agora,
          step: 2,
          answers: answersLongo,
          lastInput: null,
          result: null,
        }),
        agora,
      ),
    ).toBeNull();
    expect(
      lerRascunhoWizard(
        serializarRascunhoWizard(
          {
            step: 2,
            answers: { ...answersLongo, material: "inventado" as never },
            lastInput: null,
            result: null,
          },
          agora,
        ),
        agora,
      ),
    ).toBeNull();
    expect(
      lerRascunhoWizard(
        serializarRascunhoWizard(
          {
            step: 2,
            answers: { ...answersLongo, quantidadeVideos: 999 },
            lastInput: null,
            result: null,
          },
          agora,
        ),
        agora,
      ),
    ).toBeNull();
  });

  it("descarta etapa impossível e resultado sem entrada", () => {
    expect(
      lerRascunhoWizard(
        serializarRascunhoWizard(
          {
            step: 7,
            answers: { ...answersLongo, categoria: "videos-curtos" },
            lastInput: null,
            result: null,
          },
          agora,
        ),
        agora,
      ),
    ).toBeNull();
    expect(
      lerRascunhoWizard(
        serializarRascunhoWizard(
          {
            step: 9,
            answers: answersLongo,
            lastInput: null,
            result: estimarPreco(inputLongo),
          },
          agora,
        ),
        agora,
      ),
    ).toBeNull();
  });

  it("reconhece progresso sem tratar o estado inicial como rascunho", () => {
    expect(rascunhoTemProgresso(initialAnswers, 0, initialAnswers)).toBe(false);
    expect(rascunhoTemProgresso(initialAnswers, 1, initialAnswers)).toBe(true);
    expect(
      rascunhoTemProgresso(
        { ...initialAnswers, categoria: "videos-curtos" },
        0,
        initialAnswers,
      ),
    ).toBe(true);
  });
});
