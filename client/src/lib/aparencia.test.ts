import { describe, expect, it } from "vitest";
import { normalizarAparencia } from "./aparencia";

describe("normalizarAparencia", () => {
  it("mantém vidro quando a preferência salva é vidro", () => {
    expect(normalizarAparencia("vidro")).toBe("vidro");
  });

  it("cai para o padrão FLUI em qualquer outro valor (opt-in)", () => {
    expect(normalizarAparencia("padrao")).toBe("padrao");
    expect(normalizarAparencia(null)).toBe("padrao");
    expect(normalizarAparencia(undefined)).toBe("padrao");
    expect(normalizarAparencia("")).toBe("padrao");
    expect(normalizarAparencia("liquid-glass")).toBe("padrao");
    expect(normalizarAparencia(42)).toBe("padrao");
  });
});
