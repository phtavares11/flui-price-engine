// Chegada com rascunho restaurado.
//
// A home é uma página longa: hero, manifesto, calculadora e lista de espera.
// Se a pessoa recarrega no meio do wizard, a restauração automática de
// rolagem do navegador (principalmente no Safari) pode disputar com o
// alinhamento da etapa e deixar a tela numa seção posterior, como a lista
// de espera. Com rascunho, quem decide a posição inicial é a calculadora:
// restauração manual + alinhamento instantâneo no topo do wizard. Sem
// rascunho, ou com âncora explícita na URL, a navegação normal não muda.

export type ChegadaWizard = {
  pagina: string;
  hash: string;
  step: number;
  temProgresso: boolean;
  origemProjetoSalvo: boolean;
};

export function deveAlinharWizardNaChegada({
  pagina,
  hash,
  step,
  temProgresso,
  origemProjetoSalvo,
}: ChegadaWizard): boolean {
  if (pagina !== "inicio" && pagina !== "calcular") return false;
  // Âncora explícita (#calculadora, #waitlist...) manda na chegada.
  if (hash) return false;
  if (origemProjetoSalvo) return step >= 9;
  return temProgresso && step >= 0;
}

// Alinha sem animação. `behavior: "auto"` herdaria o
// `scroll-behavior: smooth` global e viraria uma rolagem longa pela página
// inteira — justamente a que a restauração do Safari interrompe/sobrepõe.
// Desligar o comportamento suave só durante o salto mantém o restante da
// navegação como está.
export function alinharElementoAoTopo(elemento: HTMLElement): void {
  const margem = 10;
  const destino = Math.max(
    0,
    elemento.getBoundingClientRect().top + window.scrollY - margem,
  );
  const raiz = document.documentElement;
  const comportamentoAnterior = raiz.style.scrollBehavior;
  raiz.style.scrollBehavior = "auto";
  window.scrollTo(0, destino);
  raiz.style.scrollBehavior = comportamentoAnterior;
}
