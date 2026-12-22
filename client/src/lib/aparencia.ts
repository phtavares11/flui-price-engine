// Preferência de aparência da FLUI (protótipo liquid glass, PR #7).
//
// Dois temas: "padrao" (visual atual, padrão de produção) e "vidro"
// (vidro fosco opcional, opt-in). Neste protótipo a escolha mora no
// localStorage deste dispositivo e é aplicada na hora via atributo
// data-aparencia no <html>; todo o CSS de vidro é escopado por
// html[data-aparencia="vidro"], então desligado = visual atual exato.
//
// Próximo passo se aprovado: sincronizar a preferência no perfil da
// conta (Supabase) para seguir a pessoa entre dispositivos, mantendo o
// localStorage como cache imediato para não piscar o tema errado.

export type Aparencia = "padrao" | "vidro";

export const CHAVE_APARENCIA = "flui-aparencia";
export const EVENTO_APARENCIA = "flui-aparencia-mudou";

export function normalizarAparencia(valor: unknown): Aparencia {
  return valor === "vidro" ? "vidro" : "padrao";
}

export function lerAparencia(): Aparencia {
  if (typeof window === "undefined") return "padrao";
  try {
    return normalizarAparencia(window.localStorage.getItem(CHAVE_APARENCIA));
  } catch {
    return "padrao";
  }
}

export function aplicarAparencia(aparencia: Aparencia) {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.aparencia = aparencia;
}

export function definirAparencia(aparencia: Aparencia) {
  aplicarAparencia(aparencia);
  try {
    window.localStorage.setItem(CHAVE_APARENCIA, aparencia);
  } catch {
    // Sem localStorage (modo privado etc.) o tema vale só nesta visita.
  }
  window.dispatchEvent(new CustomEvent<Aparencia>(EVENTO_APARENCIA, { detail: aparencia }));
}

// Aplica o tema salvo assim que o app monta (o script inline no
// index.html já fez isso antes da primeira pintura; isto é a rede de
// segurança para qualquer caminho que pule o inline).
export function inicializarAparencia(): Aparencia {
  const aparencia = lerAparencia();
  aplicarAparencia(aparencia);
  return aparencia;
}
