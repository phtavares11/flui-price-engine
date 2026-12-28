// Tema de aparência salvo neste dispositivo, antes da primeira pintura,
// para não piscar o tema errado. Padrão: visual atual (Padrão FLUI).
// Fica em arquivo próprio (e não inline no index.html) para a
// Content-Security-Policy poder usar script-src 'self' sem 'unsafe-inline'.
// Marca que há JavaScript: o texto inicial do index.html (para leitores
// sem JS e IAs de busca) some antes da primeira pintura e o React monta
// a aplicação no lugar, sem duplicação visual.
document.documentElement.classList.add("js");
try {
  if (localStorage.getItem("flui-aparencia") === "vidro") {
    document.documentElement.dataset.aparencia = "vidro";
  }
} catch (e) {}
