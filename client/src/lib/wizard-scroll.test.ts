import { describe, expect, it } from "vitest";
import { deveAlinharWizardNaChegada } from "./wizard-scroll";

const base = {
  pagina: "inicio",
  hash: "",
  step: 3,
  temProgresso: true,
  origemProjetoSalvo: false,
};

describe("alinhamento do wizard ao recarregar", () => {
  it("alinha na calculadora com rascunho no meio do wizard", () => {
    expect(deveAlinharWizardNaChegada(base)).toBe(true);
    expect(deveAlinharWizardNaChegada({ ...base, pagina: "calcular" })).toBe(
      true,
    );
  });

  it("alinha com resultado restaurado", () => {
    expect(deveAlinharWizardNaChegada({ ...base, step: 9 })).toBe(true);
  });

  it("não mexe na home sem rascunho", () => {
    expect(
      deveAlinharWizardNaChegada({ ...base, step: 0, temProgresso: false }),
    ).toBe(false);
  });

  it("respeita âncora explícita da URL", () => {
    expect(deveAlinharWizardNaChegada({ ...base, hash: "#waitlist" })).toBe(
      false,
    );
    expect(
      deveAlinharWizardNaChegada({ ...base, hash: "#calculadora" }),
    ).toBe(false);
  });

  it("não alinha fora das páginas da calculadora", () => {
    expect(deveAlinharWizardNaChegada({ ...base, pagina: "conta" })).toBe(
      false,
    );
    expect(deveAlinharWizardNaChegada({ ...base, pagina: "projetos" })).toBe(
      false,
    );
  });

  it("projeto salvo aberto alinha no resultado", () => {
    expect(
      deveAlinharWizardNaChegada({
        ...base,
        step: 9,
        temProgresso: false,
        origemProjetoSalvo: true,
      }),
    ).toBe(true);
  });
});
