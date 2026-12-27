// Casos dourados do engine v3.1 (motion v7: abertura + cenas + reaproveitamento por componente)
// + invariantes. Taxas mantidas: 35/55/90.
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
  it("A — simples (10 min): 4,0h → 140/220/360", () => {
    const r = estimarPreco(base);
    expect(r.horas.central).toBeCloseTo(4.0, 1);
    expect(r.precos).toEqual({
      economia: 140,
      equilibrio: 220,
      experiencia: 360,
    });
  });

  it("B — típico de canal (12 min): 7,7h → 300/470/770", () => {
    const r = estimarPreco(cenarioB);
    expect(r.horas.central).toBeCloseTo(7.7, 1);
    expect(r.precos).toEqual({
      economia: 300,
      equilibrio: 470,
      experiencia: 770,
    });
  });

  it("C — complexo (15 min, empresa): 25,0h → 1400/2250/3650", () => {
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
    expect(r.horas.central).toBeCloseTo(25.0, 1);
    expect(r.precos).toEqual({
      economia: 1400,
      equilibrio: 2250,
      experiencia: 3650,
    });
  });

  it("D — urgente (= B, prazo 1 dia, carga 7,7h/dia): 340/530/870", () => {
    const r = estimarPreco({ ...cenarioB, prazoDias: 1 });
    expect(r.horas.central).toBeCloseTo(7.7, 1);
    expect(r.cargaHoraria?.horasPorDia).toBeCloseTo(7.7, 1);
    expect(r.urgencia?.adicionalPercentual).toBeCloseTo(0.13, 2);
    expect(r.precos).toEqual({
      economia: 340,
      equilibrio: 530,
      experiencia: 870,
    });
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
    expect(longo.precos.equilibrio).toBeGreaterThanOrEqual(
      curto.precos.equilibrio
    );

    const umaRevisao = estimarPreco({ ...cenarioB, revisoes: 1 });
    const tresRevisoes = estimarPreco({ ...cenarioB, revisoes: 3 });
    expect(tresRevisoes.precos.equilibrio).toBeGreaterThanOrEqual(
      umaRevisao.precos.equilibrio
    );

    const semMotion = estimarPreco({ ...cenarioB, motion: "nenhum" });
    const motionElaborado = estimarPreco({ ...cenarioB, motion: "elaborado" });
    expect(motionElaborado.precos.equilibrio).toBeGreaterThanOrEqual(
      semMotion.precos.equilibrio
    );
  });

  it("urgência nasce da carga, nunca reduz preço e tem teto", () => {
    const semPressa = estimarPreco(cenarioB);
    expect(semPressa.urgencia).toBeNull();
    expect(semPressa.explicacao).toContain(
      "Prazo sugerido pela FLUI: 10 dias corridos"
    );
    expect(semPressa.explicacao).toContain("sem adicional de urgência");
    for (const prazoDias of [1, 2, 3, 5, 30]) {
      const r = estimarPreco({ ...cenarioB, prazoDias });
      expect(r.precos.equilibrio).toBeGreaterThanOrEqual(
        semPressa.precos.equilibrio
      );
      expect(r.urgencia?.adicionalPercentual ?? 0).toBeLessThanOrEqual(2);
    }
  });

  it("dificuldade mexe nas horas e no prêmio de risco, nunca na taxa", () => {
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
      estimarPreco({ ...base, material: "baguncado" as never })
    ).toThrow();
    expect(() => estimarPreco({ ...base, revisoes: 5 as never })).toThrow();
    expect(() => estimarPreco({ ...base, prazoDias: 0 })).toThrow();
    expect(() =>
      estimarPreco({ ...base, extras: ["vinheta" as never] })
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
  it("A — simples avulso: 2,1h → 70/110/190", () => {
    const r = estimarPreco(curtoSimples);
    expect(r.horas.central).toBeCloseTo(2.1, 1);
    expect(r.precos).toEqual({
      economia: 70,
      equilibrio: 110,
      experiencia: 190,
    });
    expect(r.configVersao).toBe("videos-curtos@3.1.0-beta");
    expect(r.modeloVersao).toBe("pricing-v3.1.0-beta");
    expect(r.taxaAplicada).toEqual({
      economia: 35,
      equilibrio: 55,
      experiencia: 90,
    });
  });

  it("B — típico avulso: 2,9h → 110/180/290", () => {
    const r = estimarPreco(curtoTipico);
    expect(r.horas.central).toBeCloseTo(2.9, 1);
    expect(r.precos).toEqual({
      economia: 110,
      equilibrio: 180,
      experiencia: 290,
    });
  });

  it("C — corte de podcast: 3,1h → 130/200/320", () => {
    const r = estimarPreco({
      ...curtoTipico,
      origem: "corte",
      duracaoSegundos: 60,
      material: "organizado",
      gancho: "editor",
      broll: "nenhum",
    });
    expect(r.horas.central).toBeCloseTo(3.1, 1);
    expect(r.precos).toEqual({
      economia: 130,
      equilibrio: 200,
      experiencia: 320,
    });
  });

  it("D — marca elaborado: 5,8h → 320/500/820", () => {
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
    expect(r.horas.central).toBeCloseTo(5.8, 1);
    expect(r.precos).toEqual({
      economia: 320,
      equilibrio: 500,
      experiencia: 820,
    });
  });

  it("E — pacote de 12 simples: 11,4h → 400/630/1030", () => {
    const r = estimarPreco({
      ...curtoSimples,
      quantidadeVideos: 12,
      repeticao: "template",
    });
    expect(r.horas.central).toBeCloseTo(11.4, 1);
    expect(r.precos).toEqual({
      economia: 400,
      equilibrio: 630,
      experiencia: 1030,
    });
    expect(r.precosPorVideo?.equilibrio).toBe(53);
  });

  it("F — pacote de 12 típicos: 17,8h → 700/1110/1810", () => {
    const r = estimarPreco({
      ...curtoTipico,
      quantidadeVideos: 12,
      repeticao: "template",
    });
    expect(r.horas.central).toBeCloseTo(17.8, 1);
    expect(r.precos).toEqual({
      economia: 700,
      equilibrio: 1110,
      experiencia: 1810,
    });
    expect(r.precosPorVideo?.equilibrio).toBe(93);
    expect(r.horasPorVideo).toBeCloseTo(1.48, 2);
  });

  it("G — pacote de 30 cortes: 45,6h → 1860/2900/4800", () => {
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
    expect(r.horas.central).toBeCloseTo(45.6, 1);
    expect(r.precos).toEqual({
      economia: 1860,
      equilibrio: 2900,
      experiencia: 4800,
    });
    expect(r.precosPorVideo?.equilibrio).toBe(97);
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
    expect(r.explicacao).toContain(
      "Prazo sugerido pela FLUI: 30 dias corridos"
    );
    expect(r.explicacao).toContain("sem adicional de urgência");
  });

  it("prazo curto em vídeos curtos nomeia e aplica urgência pela carga", () => {
    const pacote = {
      ...curtoTipico,
      quantidadeVideos: 12,
      repeticao: "template" as const,
    };
    const semPrazo = estimarPreco(pacote);
    const urgente = estimarPreco({ ...pacote, prazoDias: 2 });
    expect(urgente.urgencia?.prazoPedidoDias).toBe(2);
    expect(urgente.cargaHoraria?.horasPorDia).toBeGreaterThan(8);
    expect(urgente.urgencia?.adicionalPercentual).toBeGreaterThan(0);
    expect(urgente.urgencia?.adicionalPercentual).toBeLessThanOrEqual(2);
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
      experiencia: 360,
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
    expect(simples.precos.equilibrio).toBe(110);
    expect(elaborado.precos.equilibrio).toBe(180);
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

    expect(pacote12.prazoSugerido?.dias).toBe(8);
    expect(pacote30.prazoSugerido?.dias).toBe(18);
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

describe("engine v3 — dificuldade, carga horária e calibração", () => {
  const dificilViavel: EstimativaInput = {
    ...base,
    duracaoMinutos: 20,
    material: "desorganizado",
    volumeBruto: "mais-8x",
    roteiro: "sem-roteiro",
    broll: "editor-busca",
    motion: "elaborado",
    audio: "completo",
    cor: "look",
    revisoes: 3,
    cliente: "empresa-comercial",
    extras: ["legendas"],
  };

  it("taxas continuam 35/55/90 em qualquer cenário", () => {
    for (const input of [base, cenarioB, dificilViavel, curtoTipico]) {
      expect(estimarPreco(input).taxaAplicada).toEqual({
        economia: 35,
        equilibrio: 55,
        experiencia: 90,
      });
    }
  });

  it("típico de criador com prazo saudável fica pé no chão: 270/430/700", () => {
    const r = estimarPreco({ ...cenarioB, cliente: "criador-comecando" });
    expect(r.precos).toEqual({
      economia: 270,
      equilibrio: 430,
      experiencia: 700,
    });
    expect(r.cargaHoraria?.origemPrazo).toBe("sugerido");
    expect(r.cargaHoraria?.adicionalPercentual).toBe(0);
    expect(r.urgencia).toBeNull();
  });

  it("difícil viável (20 min, empresa) responde à carga, não a percentual fixo", () => {
    const seteDias = estimarPreco({ ...dificilViavel, prazoDias: 7 });
    const quatroDias = estimarPreco({ ...dificilViavel, prazoDias: 4 });
    const tresDias = estimarPreco({ ...dificilViavel, prazoDias: 3 });
    expect(seteDias.horas.central).toBeCloseTo(32.0, 1);
    expect(seteDias.cargaHoraria?.horasPorDia).toBeCloseTo(4.6, 1);
    expect(seteDias.urgencia?.adicionalPercentual).toBe(0);
    expect(seteDias.precos.equilibrio).toBe(2950);
    expect(quatroDias.cargaHoraria?.horasPorDia).toBeCloseTo(8.0, 1);
    expect(quatroDias.precos.equilibrio).toBeGreaterThan(
      seteDias.precos.equilibrio
    );
    expect(tresDias.cargaHoraria?.horasPorDia).toBeCloseTo(10.7, 1);
    expect(tresDias.precos.equilibrio).toBeGreaterThan(
      quatroDias.precos.equilibrio
    );
    expect(seteDias.dificuldade?.nivel).toBe("alta");
    expect(seteDias.dificuldade?.adicionalPercentual).toBeGreaterThan(0.25);
    expect(seteDias.dificuldade?.adicionalPercentual).toBeLessThanOrEqual(0.4);
    expect(seteDias.explicacao).toContain("prêmio de risco");
    expect(seteDias.explicacao).toContain("h por dia");
  });

  it("extremo é só estresse: alerta acima de 14h/dia, sem calibrar por ele", () => {
    const extremo = estimarPreco({
      ...dificilViavel,
      duracaoMinutos: 30,
      extras: ["legendas", "thumbnail", "cortes-verticais"],
      prazoDias: 2,
    });
    expect(extremo.horas.central).toBeGreaterThan(40);
    expect(extremo.horas.central).toBeLessThan(55);
    expect(extremo.cargaHoraria?.horasPorDia).toBeGreaterThan(14);
    expect(extremo.cargaHoraria?.nivel).toBe("emergencia");
    expect(extremo.precos).toEqual({
      economia: 7900,
      equilibrio: 12450,
      experiencia: 20350,
    });
    expect(extremo.avisos.join(" ")).toContain("emergência ou equipe");
    expect(extremo.explicacao).toContain("emergência ou equipe");
  });

  it("carga saudável não cria urgência; sugerido mostra carga sem adicional", () => {
    const informado = estimarPreco({ ...cenarioB, prazoDias: 30 });
    expect(informado.urgencia?.adicionalPercentual).toBe(0);
    expect(informado.cargaHoraria?.nivel).toBe("saudavel");
    const sugerido = estimarPreco(cenarioB);
    expect(sugerido.cargaHoraria?.origemPrazo).toBe("sugerido");
    expect(sugerido.cargaHoraria?.prazoDias).toBe(sugerido.prazoSugerido?.dias);
    expect(sugerido.cargaHoraria?.adicionalPercentual).toBe(0);
  });

  it("cadência mensal com prazo de 30 dias não vira urgência falsa", () => {
    const r = estimarPreco({
      ...curtoTipico,
      quantidadeVideos: 12,
      repeticao: "template",
      cadenciaEntrega: "ao-longo-do-mes",
      prazoDias: 30,
    });
    expect(r.cargaHoraria?.horasPorDia).toBeLessThan(1);
    expect(r.urgencia?.adicionalPercentual).toBe(0);
  });

  it("decupagem cresce com os minutos brutos e revisão é fração do projeto", () => {
    const poucoBruto = estimarPreco({
      ...dificilViavel,
      volumeBruto: "ate-3x",
    });
    const muitoBruto = estimarPreco(dificilViavel);
    const selecao = (r: ReturnType<typeof estimarPreco>) =>
      r.etapas.find(etapa => etapa.rotulo === "Seleção")?.horas ?? 0;
    expect(selecao(muitoBruto)).toBeGreaterThan(selecao(poucoBruto) * 3);
    const revisoes = (r: ReturnType<typeof estimarPreco>) =>
      r.etapas.find(etapa => etapa.rotulo === "Revisões")?.horas ?? 0;
    expect(revisoes(muitoBruto)).toBeGreaterThan(2.5);
  });
});


describe("motion v7 — abertura, cenas e reaproveitamento por componente", () => {
  it("20 min com motion elaborado: abertura uma vez + cenas nos pontos de retenção", () => {
    const r = estimarPreco({
      ...base,
      duracaoMinutos: 20,
      motion: "elaborado",
      prazoDias: 5,
    });
    const motion = r.etapas.find(etapa => etapa.rotulo === "Motion");
    // Abertura mista 2h + 7 min animados (35%) com reaproveitamento: ≈9,4h.
    expect(motion?.horas).toBeCloseTo(9.44, 1);
    expect(motion?.detalhe).toContain("decididas pelo editor");
    expect(r.horas.central).toBeCloseTo(16.4, 1);
    expect(r.precos.equilibrio).toBe(900);
    expect(r.cargaHoraria?.horasPorDia).toBeCloseTo(3.3, 1);
    expect(r.urgencia?.adicionalPercentual).toBe(0);
  });

  it("identidade pronta organizada barateia; desorganizada pode custar mais que criar", () => {
    const criar = estimarPreco({ ...curtoTipico, motion: "elaborado" });
    const pronta = estimarPreco({
      ...curtoTipico,
      motion: "elaborado",
      identidadeVisual: "pronta-organizada",
    });
    const baguncada = estimarPreco({
      ...curtoTipico,
      motion: "elaborado",
      identidadeVisual: "pronta-desorganizada",
    });
    expect(pronta.horas.central).toBeLessThan(criar.horas.central);
    expect(baguncada.horas.central).toBeGreaterThan(criar.horas.central);
    const abertura = (r: ReturnType<typeof estimarPreco>) =>
      r.etapas.find(etapa => etapa.rotulo === "Abertura de identidade")
        ?.horas;
    expect(abertura(pronta)).toBeCloseTo(0.5, 2);
    expect(abertura(criar)).toBeCloseTo(2, 2);
    expect(abertura(baguncada)).toBeCloseTo(2.5, 2);
  });

  it("pacote de 12: independentes > parecidos > quase iguais, sem desconto global", () => {
    const pacote = (repeticao: "unico" | "serie" | "template") =>
      estimarPreco({ ...curtoTipico, quantidadeVideos: 12, repeticao });
    const independentes = pacote("unico");
    const parecidos = pacote("serie");
    const iguais = pacote("template");
    expect(independentes.horas.central).toBeCloseTo(26.2, 1);
    expect(parecidos.horas.central).toBeCloseTo(21.9, 1);
    expect(iguais.horas.central).toBeCloseTo(17.8, 1);
    expect(independentes.precos.equilibrio).toBeGreaterThan(
      parecidos.precos.equilibrio
    );
    expect(parecidos.precos.equilibrio).toBeGreaterThan(
      iguais.precos.equilibrio
    );
    // Áudio, revisão e exportação não reaproveitam: mesmo no template, o
    // lote continua custando várias vezes o avulso.
    const avulso = estimarPreco(curtoTipico);
    expect(iguais.horas.central).toBeGreaterThan(avulso.horas.central * 4);
    // Abertura entra uma vez no lote, nunca por vídeo.
    const abertura = iguais.etapas.find(
      etapa => etapa.rotulo === "Abertura de identidade"
    );
    expect(abertura?.horas).toBeCloseTo(0.5, 2);
  });

  it("monotonicidade e teto: mais motion/quantidade nunca reduz, sem explosão", () => {
    const precosMotion = (["nenhum", "simples", "elaborado"] as const).map(
      motion => estimarPreco({ ...base, duracaoMinutos: 20, motion }).precos
        .equilibrio
    );
    expect(precosMotion[1]).toBeGreaterThan(precosMotion[0]);
    expect(precosMotion[2]).toBeGreaterThan(precosMotion[1]);
    let anterior = 0;
    for (const quantidadeVideos of [1, 2, 4, 12, 30, 60]) {
      const r = estimarPreco({
        ...curtoTipico,
        quantidadeVideos,
        repeticao: "template",
      });
      expect(r.precos.equilibrio).toBeGreaterThan(anterior);
      expect(Number.isFinite(r.precos.equilibrio)).toBe(true);
      anterior = r.precos.equilibrio;
    }
    // Vídeo longo no teto da duração: motion cresce com reaproveitamento,
    // não multiplica a abertura por minuto.
    const longo240 = estimarPreco({
      ...base,
      duracaoMinutos: 240,
      motion: "elaborado",
    });
    const motion240 = longo240.etapas.find(
      etapa => etapa.rotulo === "Motion"
    )?.horas;
    expect(motion240).toBeLessThan(90);
  });

  it("prazo inviável usa linguagem de risco, sem certeza excessiva", () => {
    const r = estimarPreco({
      ...curtoTipico,
      quantidadeVideos: 12,
      repeticao: "unico",
      prazoDias: 1,
    });
    expect(r.cargaHoraria?.nivel).toBe("emergencia");
    expect(r.avisos.join(" ")).toContain("pelas premissas");
    expect(r.avisos.join(" ")).toContain("tende a não caber");
    expect(r.avisos.join(" ")).not.toContain("Não cabe");
  });
});
