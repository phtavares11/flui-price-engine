import { describe, expect, it } from "vitest";
import {
  nextOverscrollZone,
  overscrollExitThreshold,
} from "./overscroll";

const longa = { viewportHeight: 800, documentHeight: 4000 }; // maxScroll 3200

describe("nextOverscrollZone", () => {
  it("topo e meio da página ficam mineral", () => {
    expect(nextOverscrollZone("topo", { ...longa, scrollY: 0 })).toBe("topo");
    // Metade da página NÃO vira azul (limiar do Gemini era cedo demais).
    expect(nextOverscrollZone("topo", { ...longa, scrollY: 1600 })).toBe("topo");
  });

  it("perto do fim vira azul do footer", () => {
    expect(nextOverscrollZone("topo", { ...longa, scrollY: 3104 })).toBe("rodape");
    expect(nextOverscrollZone("topo", { ...longa, scrollY: 3200 })).toBe("rodape");
  });

  it("histerese: afastar um pouco mantém azul, afastar bastante volta", () => {
    // 200px do fim: dentro da faixa de histerese, mantém o estado.
    expect(nextOverscrollZone("rodape", { ...longa, scrollY: 3000 })).toBe("rodape");
    expect(nextOverscrollZone("topo", { ...longa, scrollY: 3000 })).toBe("topo");
    // 400px do fim: além do limiar de saída, volta ao mineral.
    expect(nextOverscrollZone("rodape", { ...longa, scrollY: 2800 })).toBe("topo");
  });

  it("voltar ao topo sempre restaura mineral, mesmo em página curta", () => {
    const curta = { viewportHeight: 800, documentHeight: 1000 }; // maxScroll 200
    expect(nextOverscrollZone("rodape", { ...curta, scrollY: 200 })).toBe("rodape");
    expect(nextOverscrollZone("rodape", { ...curta, scrollY: 0 })).toBe("topo");
    expect(nextOverscrollZone("rodape", { ...curta, scrollY: 10 })).toBe("topo");
  });

  it("página sem rolagem fica mineral", () => {
    expect(
      nextOverscrollZone("rodape", {
        scrollY: 0,
        viewportHeight: 900,
        documentHeight: 700,
      }),
    ).toBe("topo");
  });

  it("limiar de saída é proporcional e limitado", () => {
    expect(overscrollExitThreshold(200)).toBe(140);
    expect(overscrollExitThreshold(600)).toBe(210);
    expect(overscrollExitThreshold(5000)).toBe(280);
  });
});
