// Casos dourados A–D da especificação (seção 8) + invariantes (7.4).
import { describe, expect, it } from "vitest";
import { estimarPreco } from "./engine";
import type { EstimativaInput } from "./types";

const base: EstimativaInput = {
  categoria: "youtube-longform",
  duracaoMinutos: 10,
  material: "organizado",
  volumeBruto: "ate-3x",
  roteiro: "topicos",
  broll: "nenhum",
  motion: "nenhum",
  audio: "basico",
  cor: "simples",
  revisoes: 2,
  cliente: "criador-comecando",
  prazoDias: null,
  extras: [],
};

const cenarioB: EstimativaInput = {
  ...base,
  duracaoMinutos: 12,
  material: "parcial",
  volumeBruto: "3x-8x",
  broll: "fornecido",
  motion: "simples",
  audio: "moderado",
  cliente: "canal-estabelecido",
};

describe("casos dourados da especificação", () => {
  it("A — simples (10 min): 4,1h → 140/220/370", () => {
    const r = estimarPreco(base);
    expect(r.horas.central).toBeCloseTo(4.1, 1);
    expect(r.precos).toEqual({ economia: 140, equilibrio: 220, experiencia: 370 });
  });

  it("B — típico de canal (12 min): 7,3h → 280/440/720", () => {
    const r = estimarPreco(cenarioB);
    expect(r.horas.central).toBeCloseTo(7.3, 1);
    expect(r.precos).toEqual({ economia: 280, equilibrio: 440, experiencia: 720 });
  });

  it("C — complexo (15 min, empresa): 16,0h → 700/1100/1800", () => {
    const r = estimarPreco({
      ...base,
      duracaoMinutos: 15,
      material: "desorganizado",
      volumeBruto: "mais-8x",
      roteiro: "sem-roteiro",
      broll: "editor-busca",
      motion: "elaborado",
      audio: "completo",
      cor: "look",
      revisoes: 3,
      cliente: "empresa-comercial",
    });
    expect(r.horas.central).toBeCloseTo(16.0, 1);
    expect(r.precos).toEqual({ economia: 700, equilibrio: 1100, experiencia: 1800 });
  });

  it("D — urgente (= B, prazo 1 dia): 7,3h → 370/590/960", () => {
    const r = estimarPreco({ ...cenarioB, prazoDias: 1 });
    expect(r.horas.central).toBeCloseTo(7.3, 1);
    expect(r.urgencia?.prazoConfortavelDias).toBe(3);
    expect(r.urgencia?.adicionalPercentual).toBeCloseTo(1 / 3, 2);
    expect(r.precos).toEqual({ economia: 370, equilibrio: 590, experiencia: 960 });
  });
});

describe("invariantes", () => {
  const duracoes = [1, 5, 10, 12, 20, 30, 60, 120, 240];
  const materiais = ["organizado", "parcial", "desorganizado"] as const;
  const motions = ["nenhum", "simples", "elaborado"] as const;
  const audios = ["basico", "moderado", "completo"] as const;
  const clientes = [
    "criador-comecando",
    "canal-estabelecido",
    "empresa-comercial",
  ] as const;

  it("faixa nunca colapsa e nada é zero/negativo/não finito", () => {
    for (const duracaoMinutos of duracoes)
      for (const material of materiais)
        for (const motion of motions)
          for (const audio of audios)
            for (const cliente of clientes) {
              const r = estimarPreco({
                ...base,
                duracaoMinutos,
                material,
                motion,
                audio,
                cliente,
              });
              expect(r.precos.economia).toBeLessThan(r.precos.equilibrio);
              expect(r.precos.equilibrio).toBeLessThan(r.precos.experiencia);
              expect(r.horas.central).toBeGreaterThanOrEqual(2);
              expect(r.horas.min).toBeLessThanOrEqual(r.horas.central);
              expect(r.horas.central).toBeLessThanOrEqual(r.horas.max);
              for (const preco of Object.values(r.precos)) {
                expect(Number.isFinite(preco)).toBe(true);
                expect(preco).toBeGreaterThan(0);
              }
              expect(r.ajusteCliente.multiplicador).toBeGreaterThanOrEqual(0.9);
              expect(r.ajusteCliente.multiplicador).toBeLessThanOrEqual(1.3);
            }
  });

  it("preço não cai quando duração, revisões ou complexidade aumentam", () => {
    const curto = estimarPreco({ ...cenarioB, duracaoMinutos: 8 });
    const longo = estimarPreco({ ...cenarioB, duracaoMinutos: 20 });
    expect(longo.precos.equilibrio).toBeGreaterThanOrEqual(curto.precos.equilibrio);

    const umaRevisao = estimarPreco({ ...cenarioB, revisoes: 1 });
    const tresRevisoes = estimarPreco({ ...cenarioB, revisoes: 3 });
    expect(tresRevisoes.precos.equilibrio).toBeGreaterThanOrEqual(
      umaRevisao.precos.equilibrio,
    );

    const semMotion = estimarPreco({ ...cenarioB, motion: "nenhum" });
    const motionElaborado = estimarPreco({ ...cenarioB, motion: "elaborado" });
    expect(motionElaborado.precos.equilibrio).toBeGreaterThanOrEqual(
      semMotion.precos.equilibrio,
    );
  });

  it("urgência nunca reduz preço e nunca passa de +50%", () => {
    const semPressa = estimarPreco(cenarioB);
    expect(semPressa.urgencia).toBeNull();
    expect(semPressa.explicacao).toContain("Sem prazo definido");
    expect(semPressa.explicacao).toContain("sem adicional de urgência");
    for (const prazoDias of [1, 2, 3, 5, 30]) {
      const r = estimarPreco({ ...cenarioB, prazoDias });
      expect(r.precos.equilibrio).toBeGreaterThanOrEqual(semPressa.precos.equilibrio);
      expect(r.urgencia?.adicionalPercentual ?? 0).toBeLessThanOrEqual(0.5);
    }
  });

  it("dificuldade mexe nas horas, nunca na taxa", () => {
    const simples = estimarPreco(base);
    const dificil = estimarPreco({
      ...base,
      material: "desorganizado",
      motion: "elaborado",
      audio: "completo",
    });
    expect(dificil.taxaAplicada).toEqual(simples.taxaAplicada);
    expect(dificil.horas.central).toBeGreaterThan(simples.horas.central);
  });
});

describe("validação", () => {
  it("rejeita duração inválida", () => {
    for (const duracaoMinutos of [0, -5, NaN, Infinity, 241]) {
      expect(() => estimarPreco({ ...base, duracaoMinutos })).toThrow();
    }
  });

  it("rejeita valores fora dos conjuntos permitidos", () => {
    expect(() =>
      estimarPreco({ ...base, material: "baguncado" as never }),
    ).toThrow();
    expect(() => estimarPreco({ ...base, revisoes: 5 as never })).toThrow();
    expect(() => estimarPreco({ ...base, prazoDias: 0 })).toThrow();
    expect(() =>
      estimarPreco({ ...base, extras: ["vinheta" as never] }),
    ).toThrow();
  });
});
