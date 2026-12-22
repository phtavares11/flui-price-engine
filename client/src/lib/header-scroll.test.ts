import { describe, expect, it } from "vitest";
import { initialHeaderScrollState, nextHeaderScrollState } from "./header-scroll";

const move = (positions: number[]) =>
  positions.reduce(
    (state, y) => nextHeaderScrollState(state, y),
    initialHeaderScrollState(0),
  );

describe("header inteligente", () => {
  it("fica no estado de topo perto do início", () => {
    expect(move([0, 12, 24]).mode).toBe("top");
    expect(move([0, 80, 20]).mode).toBe("top");
  });

  it("some ao descer além do limiar", () => {
    expect(move([0, 100, 170]).mode).toBe("hidden");
  });

  it("não pisca com subida curta e reaparece ao subir bastante", () => {
    const hidden = move([0, 300]);
    const smallUp = nextHeaderScrollState(hidden, 260);
    expect(smallUp.mode).toBe("hidden");
    expect(nextHeaderScrollState(smallUp, 210).mode).toBe("visible");
  });

  it("micro-movimentos em direções opostas não acumulam", () => {
    const hidden = move([0, 400]);
    let state = hidden;
    for (const y of [380, 395, 375, 390, 370]) {
      state = nextHeaderScrollState(state, y);
    }
    expect(state.mode).toBe("hidden");
  });

  it("menu/modal/foco forçam visibilidade", () => {
    const hidden = move([0, 400]);
    expect(nextHeaderScrollState(hidden, 400, true).mode).toBe("visible");
  });
});
