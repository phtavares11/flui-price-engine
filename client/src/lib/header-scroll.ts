// Header inteligente: some ao descer, reaparece ao subir bastante.
// A lógica fica isolada e testável; o componente só escuta a rolagem.

export type HeaderMode = "top" | "visible" | "hidden";

export type HeaderScrollState = {
  mode: HeaderMode;
  lastY: number;
  upDistance: number;
  downDistance: number;
};

export const HEADER_TOP_LIMIT = 24;
export const HEADER_HIDE_AFTER_Y = 160;
export const HEADER_HIDE_DISTANCE = 48;
export const HEADER_SHOW_DISTANCE = 80;

export const initialHeaderScrollState = (y = 0): HeaderScrollState => ({
  mode: y <= HEADER_TOP_LIMIT ? "top" : "visible",
  lastY: Math.max(0, y),
  upDistance: 0,
  downDistance: 0,
});

export function nextHeaderScrollState(
  state: HeaderScrollState,
  rawY: number,
  forceVisible = false,
): HeaderScrollState {
  const y = Math.max(0, rawY);
  const delta = y - state.lastY;

  if (forceVisible || y <= HEADER_TOP_LIMIT) {
    return {
      mode: y <= HEADER_TOP_LIMIT ? "top" : "visible",
      lastY: y,
      upDistance: 0,
      downDistance: 0,
    };
  }

  if (delta > 0) {
    const downDistance = state.downDistance + delta;
    const shouldHide = y > HEADER_HIDE_AFTER_Y && downDistance >= HEADER_HIDE_DISTANCE;
    return {
      mode: shouldHide ? "hidden" : state.mode === "top" ? "visible" : state.mode,
      lastY: y,
      upDistance: 0,
      downDistance: shouldHide ? 0 : downDistance,
    };
  }

  if (delta < 0) {
    const upDistance = state.upDistance + Math.abs(delta);
    const shouldShow = state.mode === "hidden" && upDistance >= HEADER_SHOW_DISTANCE;
    return {
      mode: shouldShow ? "visible" : state.mode,
      lastY: y,
      upDistance: shouldShow ? 0 : upDistance,
      downDistance: 0,
    };
  }

  return { ...state, lastY: y };
}
