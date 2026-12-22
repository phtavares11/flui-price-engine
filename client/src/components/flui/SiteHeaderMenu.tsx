// Topo + menu lateral da FLUI (Fase C).
//
// O Paulo gosta muito deste menu: visual, painel lateral, numeração e
// comportamento foram preservados exatamente como estavam na landing.
// A única mudança é o conteúdo: os itens acompanham o estado da conta
// (ver client/src/lib/navegacao.ts). "Meus projetos" vive só aqui dentro,
// sem atalho no topo.

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, CircleUserRound, LogOut, Menu, X } from "lucide-react";
import AparenciaControl from "./AparenciaControl";
import { LOGO_IMAGE } from "./flui-format";
import type { ItemMenu } from "@/lib/navegacao";
import { initialHeaderScrollState, nextHeaderScrollState } from "@/lib/header-scroll";

type SiteHeaderMenuProps = {
  menuOpen: boolean;
  onOpenMenu: () => void;
  onCloseMenu: () => void;
  onBrand: () => void;
  itens: ItemMenu[];
  onNavigate: (item: ItemMenu) => void;
  userEmail: string | null;
  onOpenProfile: (mode: "entrar" | "cadastrar") => void;
  onOpenConta: () => void;
  onLogout: () => void;
};

export default function SiteHeaderMenu({
  menuOpen,
  onOpenMenu,
  onCloseMenu,
  onBrand,
  itens,
  onNavigate,
  userEmail,
  onOpenProfile,
  onOpenConta,
  onLogout,
}: SiteHeaderMenuProps) {
  const [headerState, setHeaderState] = useState(() =>
    initialHeaderScrollState(typeof window === "undefined" ? 0 : window.scrollY),
  );
  const [headerFocused, setHeaderFocused] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const forceVisibleRef = useRef(false);
  forceVisibleRef.current = menuOpen || headerFocused || modalOpen;

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      setHeaderState((current) =>
        nextHeaderScrollState(current, window.scrollY, forceVisibleRef.current),
      );
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    const checkModal = () => setModalOpen(Boolean(document.querySelector(".modal-layer")));
    const observer = new MutationObserver(checkModal);
    observer.observe(document.body, { childList: true, subtree: true });
    checkModal();
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  useEffect(() => {
    if (menuOpen || headerFocused || modalOpen) {
      setHeaderState((current) => nextHeaderScrollState(current, window.scrollY, true));
    }
  }, [menuOpen, headerFocused, modalOpen]);

  const headerMode = menuOpen || headerFocused || modalOpen ? "visible" : headerState.mode;

  return (
    <>
      <header
        className={`site-header is-${headerMode}`}
        data-header-state={headerMode}
        onFocus={() => setHeaderFocused(true)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
            setHeaderFocused(false);
          }
        }}
      >
        <button className="brand-lockup" onClick={onBrand} aria-label="Voltar ao início">
          <span className="brand-symbol"><img src={LOGO_IMAGE} alt="" /></span>
        </button>
        <div className="header-meta"><span className="header-rule" /><span>PRICE ENGINE · MVP</span></div>
        <button className="menu-trigger" onClick={onOpenMenu} aria-label="Abrir menu"><Menu size={21} strokeWidth={1.8} /></button>
      </header>

      {menuOpen && (
        <div className="menu-layer" role="dialog" aria-modal="true" aria-label="Menu principal">
          <button className="menu-scrim" aria-label="Fechar menu" onClick={onCloseMenu} />
          <aside className="menu-panel">
            <div className="menu-panel-top"><span>FLUI / MENU</span><button className="icon-button" onClick={onCloseMenu} aria-label="Fechar menu"><X size={20} /></button></div>
            <nav className="menu-nav">
              {itens.map((item, index) => (
                <button key={item.rotulo} onClick={() => onNavigate(item)}>
                  <span>{(index + 1).toString().padStart(2, "0")}</span>
                  {item.rotulo}
                  <ArrowUpRight size={18} />
                </button>
              ))}
            </nav>
            <div className="menu-account">
              {userEmail ? (
                <><div className="account-line"><CircleUserRound size={19} /><div><span>Sua conta FLUI</span><strong>{userEmail}</strong></div></div><div className="account-actions"><button className="small-blue-button" onClick={onOpenConta}>Minha conta</button><button className="text-button" onClick={onLogout}><LogOut size={16} />Sair</button></div></>
              ) : (
                <><p>Calcule sem conta. Entre para salvar projetos, ver de qualquer dispositivo e relatar preços reais.</p><div className="account-actions"><button className="small-blue-button" onClick={() => onOpenProfile("cadastrar")}>Criar conta</button><button className="text-button" onClick={() => onOpenProfile("entrar")}>Entrar</button></div></>
              )}
              <AparenciaControl variante="menu" />
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
