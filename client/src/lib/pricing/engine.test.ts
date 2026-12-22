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
    expect(semPressa.explicacao).toContain("Prazo sugerido pela FLUI: 10 dias corridos");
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
import type { EstimativaVideosCurtosInput } from "./types";

const curtoSimples: EstimativaVideosCurtosInput = {
  categoria: "videos-curtos",
  origem: "original",
  quantidadeVideos: 1,
  duracaoSegundos: 30,
  material: "organizado",
  gancho: "pronto",
  repeticao: "unico",
  legenda: "simples",
  broll: "nenhum",
  motion: "simples",
  audio: "basico",
  cor: "simples",
  revisoes: 1,
  cliente: "criador-comecando",
  cadenciaEntrega: "tudo-junto",
  prazoDias: null,
  extras: [],
};

const curtoTipico: EstimativaVideosCurtosInput = {
  ...curtoSimples,
  duracaoSegundos: 45,
  material: "parcial",
  gancho: "topicos",
  legenda: "animada",
  broll: "fornecido",
  audio: "moderado",
  revisoes: 2,
  cliente: "canal-estabelecido",
};

describe("vídeos curtos — cenários dourados A–G", () => {
  it("A — simples avulso: 1,7h → 60/90/150", () => {
    const r = estimarPreco(curtoSimples);
    expect(r.horas.central).toBeCloseTo(1.7, 1);
    expect(r.precos).toEqual({
      economia: 60,
      equilibrio: 90,
      experiencia: 150,
    });
    expect(r.configVersao).toBe("videos-curtos@0.1.0-beta");
  });

  it("B — típico avulso: 2,6h → 100/160/250", () => {
    const r = estimarPreco(curtoTipico);
    expect(r.horas.central).toBeCloseTo(2.6, 1);
    expect(r.precos).toEqual({
      economia: 100,
      equilibrio: 160,
      experiencia: 250,
    });
  });

  it("C — corte de podcast: 2,7h → 110/170/270", () => {
    const r = estimarPreco({
      ...curtoTipico,
      origem: "corte",
      duracaoSegundos: 60,
      material: "organizado",
      gancho: "editor",
      broll: "nenhum",
    });
    expect(r.horas.central).toBeCloseTo(2.7, 1);
    expect(r.precos).toEqual({
      economia: 110,
      equilibrio: 170,
      experiencia: 270,
    });
  });

  it("D — marca elaborado: 3,9h → 170/270/440", () => {
    const r = estimarPreco({
      ...curtoTipico,
      duracaoSegundos: 60,
      material: "desorganizado",
      gancho: "editor",
      broll: "editor-busca",
      motion: "elaborado",
      audio: "completo",
      cor: "look",
      revisoes: 3,
      cliente: "empresa-comercial",
    });
    expect(r.horas.central).toBeCloseTo(3.9, 1);
    expect(r.precos).toEqual({
      economia: 170,
      equilibrio: 270,
      experiencia: 440,
    });
  });

  it("E — pacote de 12 simples: 14,5h → 510/800/1310", () => {
    const r = estimarPreco({
      ...curtoSimples,
      quantidadeVideos: 12,
      repeticao: "template",
    });
    expect(r.horas.central).toBeCloseTo(14.5, 1);
    expect(r.precos).toEqual({
      economia: 510,
      equilibrio: 800,
      experiencia: 1310,
    });
    expect(r.precosPorVideo?.equilibrio).toBe(67);
  });

  it("F — pacote de 12 típicos: 22,7h → 870/1370/2250", () => {
    const r = estimarPreco({
      ...curtoTipico,
      quantidadeVideos: 12,
      repeticao: "template",
    });
    expect(r.horas.central).toBeCloseTo(22.7, 1);
    expect(r.precos).toEqual({
      economia: 870,
      equilibrio: 1370,
      experiencia: 2250,
    });
    expect(r.precosPorVideo?.equilibrio).toBe(114);
    expect(r.horasPorVideo).toBeCloseTo(1.89, 2);
  });

  it("G — pacote de 30 cortes: 53,9h → 2100/3250/5350", () => {
    const r = estimarPreco({
      ...curtoTipico,
      origem: "corte",
      quantidadeVideos: 30,
      duracaoSegundos: 60,
      material: "organizado",
      gancho: "editor",
      repeticao: "template",
      broll: "nenhum",
    });
    expect(r.horas.central).toBeCloseTo(53.9, 1);
    expect(r.precos).toEqual({
      economia: 2100,
      equilibrio: 3250,
      experiencia: 5350,
    });
    expect(r.precosPorVideo?.equilibrio).toBe(108);
  });
});

describe("vídeos curtos — invariantes e validação", () => {
  it("lote com template custa menos que repetir o avulso, sem colapsar a faixa", () => {
    const avulso = estimarPreco(curtoTipico);
    const lote = estimarPreco({
      ...curtoTipico,
      quantidadeVideos: 12,
      repeticao: "template",
    });
    expect(lote.precos.equilibrio).toBeLessThan(avulso.precos.equilibrio * 12);
    expect(lote.precos.economia).toBeLessThan(lote.precos.equilibrio);
    expect(lote.precos.equilibrio).toBeLessThan(lote.precos.experiencia);
    expect(lote.horas.central).toBeGreaterThanOrEqual(1.5);
  });

  it("quantidade, duração e complexidade não reduzem o preço", () => {
    const um = estimarPreco(curtoTipico);
    const doze = estimarPreco({
      ...curtoTipico,
      quantidadeVideos: 12,
      repeticao: "template",
    });
    const maisLongo = estimarPreco({ ...curtoTipico, duracaoSegundos: 90 });
    const elaborado = estimarPreco({ ...curtoTipico, motion: "elaborado" });
    expect(doze.precos.equilibrio).toBeGreaterThan(um.precos.equilibrio);
    expect(maisLongo.precos.equilibrio).toBeGreaterThanOrEqual(
      um.precos.equilibrio
    );
    expect(elaborado.precos.equilibrio).toBeGreaterThanOrEqual(
      um.precos.equilibrio
    );
  });

  it("cadência mensal não vira urgência quando o prazo acompanha a cadência", () => {
    const r = estimarPreco({
      ...curtoTipico,
      quantidadeVideos: 12,
      repeticao: "template",
      cadenciaEntrega: "ao-longo-do-mes",
      prazoDias: 30,
    });
    expect(r.urgencia?.adicionalPercentual).toBe(0);
  });

  it("não sei/sem prazo é escolha consciente: FLUI sugere, sem urgência", () => {
    const r = estimarPreco({
      ...curtoTipico,
      quantidadeVideos: 12,
      repeticao: "template",
      cadenciaEntrega: "ao-longo-do-mes",
      prazoDias: null,
    });
    expect(r.urgencia).toBeNull();
    expect(r.explicacao).toContain("Prazo sugerido pela FLUI: 30 dias corridos");
    expect(r.explicacao).toContain("sem adicional de urgência");
  });

  it("prazo curto em vídeos curtos nomeia e aplica urgência com teto", () => {
    const semPrazo = estimarPreco(curtoTipico);
    const urgente = estimarPreco({ ...curtoTipico, prazoDias: 1 });
    expect(urgente.urgencia?.prazoPedidoDias).toBe(1);
    expect(urgente.urgencia?.adicionalPercentual).toBeGreaterThan(0);
    expect(urgente.urgencia?.adicionalPercentual).toBeLessThanOrEqual(0.5);
    expect(urgente.precos.equilibrio).toBeGreaterThan(
      semPrazo.precos.equilibrio
    );
    expect(urgente.explicacao).toContain("urgência");
    expect(urgente.confianca).toEqual(semPrazo.confianca);
  });

  it("rejeita quantidade, duração e extras inválidos", () => {
    expect(() =>
      estimarPreco({ ...curtoSimples, quantidadeVideos: 0 })
    ).toThrow();
    expect(() =>
      estimarPreco({ ...curtoSimples, quantidadeVideos: 61 })
    ).toThrow();
    expect(() =>
      estimarPreco({ ...curtoSimples, quantidadeVideos: 1.5 })
    ).toThrow();
    expect(() =>
      estimarPreco({ ...curtoSimples, duracaoSegundos: 181 })
    ).toThrow();
    expect(() =>
      estimarPreco({ ...curtoSimples, extras: ["publicacao" as never] })
    ).toThrow();
  });
});

describe("prazo sugerido pela FLUI", () => {
  it("respeita as âncoras do Paulo no YouTube longo", () => {
    const facil = estimarPreco(base); // 10 min, pouca complexidade
    const medio = estimarPreco({ ...cenarioB, duracaoMinutos: 20 });
    const dificil = estimarPreco({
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

    expect(facil.prazoSugerido).toMatchObject({ dias: 5, nivel: "simples" });
    expect(medio.prazoSugerido).toMatchObject({
      dias: 10,
      nivel: "elaborado",
    });
    expect(dificil.prazoSugerido).toMatchObject({
      dias: 14,
      nivel: "complexo",
    });
    // Exibir a sugestão não muda os preços dourados sem prazo.
    expect(facil.precos).toEqual({
      economia: 140,
      equilibrio: 220,
      experiencia: 370,
    });
    expect(facil.urgencia).toBeNull();
  });

  it("respeita as âncoras do Paulo no curto avulso", () => {
    const simples = estimarPreco(curtoSimples);
    const elaborado = estimarPreco(curtoTipico);
    const complexo = estimarPreco({
      ...curtoTipico,
      duracaoSegundos: 60,
      material: "desorganizado",
      gancho: "editor",
      broll: "editor-busca",
      motion: "elaborado",
      audio: "completo",
      cor: "look",
      revisoes: 3,
      cliente: "empresa-comercial",
    });

    expect(simples.prazoSugerido).toMatchObject({
      dias: 3,
      nivel: "simples",
    });
    expect(elaborado.prazoSugerido).toMatchObject({
      dias: 5,
      nivel: "elaborado",
    });
    expect(complexo.prazoSugerido).toMatchObject({
      dias: 14,
      nivel: "complexo",
    });
    expect(simples.precos.equilibrio).toBe(90);
    expect(elaborado.precos.equilibrio).toBe(160);
    expect(complexo.urgencia).toBeNull();
  });

  it("pacote grande escala além da âncora e cadência é respeitada", () => {
    const pacote12 = estimarPreco({
      ...curtoTipico,
      quantidadeVideos: 12,
      repeticao: "template",
    });
    const pacote30 = estimarPreco({
      ...curtoTipico,
      origem: "corte",
      quantidadeVideos: 30,
      duracaoSegundos: 60,
      material: "organizado",
      gancho: "editor",
      repeticao: "template",
      broll: "nenhum",
    });
    const pacoteComplexo30 = estimarPreco({
      ...curtoTipico,
      quantidadeVideos: 30,
      duracaoSegundos: 60,
      material: "desorganizado",
      gancho: "editor",
      repeticao: "template",
      broll: "editor-busca",
      motion: "elaborado",
      audio: "completo",
      cor: "look",
      revisoes: 3,
    });
    const mensal = estimarPreco({
      ...curtoTipico,
      quantidadeVideos: 12,
      repeticao: "template",
      cadenciaEntrega: "ao-longo-do-mes",
    });

    expect(pacote12.prazoSugerido?.dias).toBe(10);
    expect(pacote30.prazoSugerido?.dias).toBe(20);
    expect(pacoteComplexo30.prazoSugerido?.dias).toBeGreaterThan(14);
    expect(mensal.prazoSugerido?.dias).toBe(30);
    expect(pacoteComplexo30.urgencia).toBeNull();
  });

  it("duração e complexidade maiores nunca reduzem a sugestão", () => {
    const longoCurto = estimarPreco({ ...cenarioB, duracaoMinutos: 8 });
    const longoMaior = estimarPreco({ ...cenarioB, duracaoMinutos: 60 });
    const longoComplexo = estimarPreco({
      ...cenarioB,
      motion: "elaborado",
      audio: "completo",
      cor: "look",
    });
    const curtoCurto = estimarPreco({ ...curtoTipico, duracaoSegundos: 30 });
    const curtoMaior = estimarPreco({ ...curtoTipico, duracaoSegundos: 180 });
    const curtoComplexo = estimarPreco({
      ...curtoTipico,
      motion: "elaborado",
      audio: "completo",
      cor: "look",
    });

    expect(longoMaior.prazoSugerido?.dias).toBeGreaterThanOrEqual(
      longoCurto.prazoSugerido?.dias ?? 0
    );
    expect(longoComplexo.prazoSugerido?.dias).toBeGreaterThanOrEqual(
      longoCurto.prazoSugerido?.dias ?? 0
    );
    expect(curtoMaior.prazoSugerido?.dias).toBeGreaterThanOrEqual(
      curtoCurto.prazoSugerido?.dias ?? 0
    );
    expect(curtoComplexo.prazoSugerido?.dias).toBeGreaterThanOrEqual(
      curtoCurto.prazoSugerido?.dias ?? 0
    );
  });
});
