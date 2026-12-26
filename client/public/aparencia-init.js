// Tema de aparência salvo neste dispositivo, antes da primeira pintura,
// para não piscar o tema errado. Padrão: visual atual (Padrão FLUI).
// Fica em arquivo próprio (e não inline no index.html) para a
// Content-Security-Policy poder usar script-src 'self' sem 'unsafe-inline'.
try {
  if (localStorage.getItem("flui-aparencia") === "vidro") {
    document.documentElement.dataset.aparencia = "vidro";
  }
} catch (e) {}
