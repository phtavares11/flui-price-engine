// Controle de aparência: Padrão FLUI × Vidro fosco (protótipo PR #7).
//
// Vive no rodapé do menu (testável logado ou não) e em Minha conta /
// configurações. A escolha aplica na hora e persiste neste dispositivo
// (localStorage); ver client/src/lib/aparencia.ts para o plano de
// sincronizar na conta se o tema for aprovado.

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import {
  EVENTO_APARENCIA,
  definirAparencia,
  lerAparencia,
  type Aparencia,
} from "@/lib/aparencia";

const OPCOES: { valor: Aparencia; rotulo: string; detalhe: string }[] = [
  { valor: "padrao", rotulo: "Padrão FLUI", detalhe: "Visual atual" },
  { valor: "vidro", rotulo: "Vidro fosco", detalhe: "Efeito liquid glass" },
];

export default function AparenciaControl({ variante = "menu" }: { variante?: "menu" | "conta" }) {
  const [aparencia, setAparencia] = useState<Aparencia>(() => lerAparencia());

  useEffect(() => {
    const aoMudar = (evento: Event) => {
      setAparencia((evento as CustomEvent<Aparencia>).detail);
    };
    const aoStorage = () => setAparencia(lerAparencia());
    window.addEventListener(EVENTO_APARENCIA, aoMudar);
    window.addEventListener("storage", aoStorage);
    return () => {
      window.removeEventListener(EVENTO_APARENCIA, aoMudar);
      window.removeEventListener("storage", aoStorage);
    };
  }, []);

  return (
    <div className={`aparencia-control aparencia-control-${variante}`}>
      <div className="aparencia-control-top">
        <span>APARÊNCIA</span>
        <span className="aparencia-control-estado">
          {aparencia === "vidro" ? "Vidro ligado" : "Padrão"}
        </span>
      </div>
      <div className="aparencia-segmented" role="group" aria-label="Tema de aparência">
        {OPCOES.map((opcao) => {
          const ativa = aparencia === opcao.valor;
          return (
            <button
              key={opcao.valor}
              type="button"
              className={ativa ? "aparencia-opcao ativa" : "aparencia-opcao"}
              aria-pressed={ativa}
              onClick={() => definirAparencia(opcao.valor)}
            >
              <strong>
                {opcao.rotulo}
                {ativa && <Check size={14} aria-hidden="true" />}
              </strong>
              <small>{opcao.detalhe}</small>
            </button>
          );
        })}
      </div>
      {variante === "conta" && (
        <p className="aparencia-control-nota">
          Neste protótipo a escolha fica salva neste dispositivo. Se o tema for aprovado, ela
          passa a seguir a sua conta entre dispositivos.
        </p>
      )}
    </div>
  );
}
