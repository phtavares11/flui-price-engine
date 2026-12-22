import { describe, expect, it } from "vitest";
import { toggleChoice, toggleSemPrazo } from "./wizard-toggle";

describe("toggleChoice (opção desclicável)", () => {
  it("seleciona quando nada estava escolhido", () => {
    expect(toggleChoice<string>(undefined, "parcial")).toBe("parcial");
  });

  it("troca para outra opção", () => {
    expect(toggleChoice("parcial", "organizado")).toBe("organizado");
  });

  it("tocar de novo na selecionada limpa a seleção", () => {
    expect(toggleChoice("parcial", "parcial")).toBeUndefined();
    expect(toggleChoice(12, 12)).toBeUndefined();
  });
});

describe("toggleSemPrazo", () => {
  it("marca sem prazo a partir de nenhuma escolha", () => {
    expect(toggleSemPrazo(undefined)).toBeNull();
  });

  it("tocar de novo desmarca e volta a 'ainda não escolheu'", () => {
    expect(toggleSemPrazo(null)).toBeUndefined();
  });

  it("substitui um prazo informado pela escolha sem prazo", () => {
    expect(toggleSemPrazo(7)).toBeNull();
  });
});
