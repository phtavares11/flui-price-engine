// Cor do overscroll elástico (rubber-band do Safari/iOS).
//
// O Safari pinta a área além das bordas com o fundo propagado de
// html/body — não com a metade inferior de um gradiente. Por isso o
// estado é explícito: mineral no topo e azul do footer perto do fim.
//
// Não usamos "metade da página" como limiar: o elástico de baixo só
// acontece no fim, então a troca para azul só perto do fim, com
// histerese para não piscar ao afastar. Métricas de rolagem (em vez de
// IntersectionObserver do footer) funcionam em todas as rotas SPA,
// inclusive páginas sem footer ou com altura mudando.

export type OverscrollZone = "topo" | "rodape";

export type OverscrollMetrics = {
  scrollY: number;
  viewportHeight: number;
  documentHeight: number;
};

// Cores reais da FLUI (tokens --flui-mineral e --flui-blue em index.css).
export const OVERSCROLL_CORES: Record<OverscrollZone, string> = {
  topo: "#d9d9d9",
  rodape: "#1554e8",
};

export const OVERSCROLL_TOPO_LIMITE = 24;
export const OVERSCROLL_ENTRA_RODAPE_PX = 96;

export function overscrollExitThreshold(maxScroll: number): number {
  // Histerese proporcional em páginas curtas, limitada em páginas longas.
  return Math.min(280, Math.max(140, maxScroll * 0.35));
}

export function nextOverscrollZone(
  current: OverscrollZone,
  metrics: OverscrollMetrics,
): OverscrollZone {
  const scrollY = Math.max(0, metrics.scrollY);
  const maxScroll = Math.max(0, metrics.documentHeight - metrics.viewportHeight);

  // Página sem rolagem ou de volta ao topo: elástico claro.
  if (maxScroll <= 0 || scrollY <= OVERSCROLL_TOPO_LIMITE) return "topo";

  const distanceToBottom = Math.max(0, maxScroll - scrollY);
  if (distanceToBottom <= OVERSCROLL_ENTRA_RODAPE_PX) return "rodape";
  if (distanceToBottom > overscrollExitThreshold(maxScroll)) return "topo";

  return current;
}

function readMetrics(): OverscrollMetrics {
  const doc = document.documentElement;
  return {
    scrollY: window.scrollY,
    viewportHeight: window.innerHeight,
    documentHeight: Math.max(doc.scrollHeight, document.body?.scrollHeight ?? 0),
  };
}

export function aplicarOverscroll(zone: OverscrollZone) {
  const cor = OVERSCROLL_CORES[zone];
  const html = document.documentElement;
  html.dataset.overscroll = zone;
  // Safari pode usar html ou body para o rubber-band; os dois juntos.
  html.style.backgroundColor = cor;
  if (document.body) document.body.style.backgroundColor = cor;
}

// Instala o acompanhamento com listener passivo + rAF, escrevendo estilo
// só quando a zona muda. ResizeObserver cobre rotas SPA e conteúdo que
// muda de altura sem rolagem; resize/orientação cobrem o viewport.
export function inicializarOverscroll(): () => void {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return () => {};
  }

  let zone: OverscrollZone = "topo";
  let frame = 0;
  let applied = false;

  const update = () => {
    frame = 0;
    const next = nextOverscrollZone(zone, readMetrics());
    if (!applied || next !== zone) {
      zone = next;
      applied = true;
      aplicarOverscroll(zone);
    }
  };

  const schedule = () => {
    if (!frame) frame = window.requestAnimationFrame(update);
  };

  update();
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule, { passive: true });
  window.addEventListener("orientationchange", schedule, { passive: true });
  window.visualViewport?.addEventListener("resize", schedule, { passive: true });

  let observer: ResizeObserver | undefined;
  if (typeof ResizeObserver !== "undefined" && document.body) {
    observer = new ResizeObserver(schedule);
    observer.observe(document.body);
    observer.observe(document.documentElement);
  }

  return () => {
    if (frame) window.cancelAnimationFrame(frame);
    window.removeEventListener("scroll", schedule);
    window.removeEventListener("resize", schedule);
    window.removeEventListener("orientationchange", schedule);
    window.visualViewport?.removeEventListener("resize", schedule);
    observer?.disconnect();
  };
}
