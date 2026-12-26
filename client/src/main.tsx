import { createRoot } from "react-dom/client";
import App from "./App";
import { inicializarAparencia } from "./lib/aparencia";
import { inicializarOverscroll } from "./lib/overscroll";
import { initialAnswers } from "./components/flui/flui-format";
import {
  CHAVE_RASCUNHO_WIZARD,
  lerRascunhoWizard,
  rascunhoTemProgresso,
} from "./lib/wizard-rascunho";
import "./index.css";

inicializarAparencia();
inicializarOverscroll();

// Com rascunho do wizard, a posição ao recarregar é decidida pela
// calculadora (topo da etapa/resultado), não pela restauração automática
// de rolagem do navegador — no Safari ela pode deixar a tela na lista de
// espera. Isto precisa valer antes da primeira pintura; o componente faz
// o alinhamento. Sem rascunho ou com âncora na URL, nada muda.
try {
  const { pathname, hash } = window.location;
  if ((pathname === "/" || pathname === "/calcular") && !hash) {
    const rascunho = lerRascunhoWizard(
      window.localStorage.getItem(CHAVE_RASCUNHO_WIZARD),
    );
    const resultadoSalvo =
      pathname === "/calcular" &&
      window.sessionStorage.getItem("flui-abrir-resultado");
    if (
      (rascunho &&
        rascunhoTemProgresso(rascunho.answers, rascunho.step, initialAnswers)) ||
      resultadoSalvo
    ) {
      window.history.scrollRestoration = "manual";
    }
  }
} catch {
  // Sem armazenamento, a navegação segue o comportamento padrão.
}

createRoot(document.getElementById("root")!).render(<App />);
