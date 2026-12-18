// Arquitetura de navegação da FLUI (Fase C).
//
// Decisões do Paulo: o menu lateral existente é preservado (visual e
// comportamento) — só os itens mudam conforme o estado da conta.
// "Meus projetos" vive somente dentro do menu, sem atalho no topo.
// Ao entrar na conta, a pessoa cai sempre em /conta.

export type PaginaFlui = "inicio" | "calcular" | "projetos" | "relatos" | "conta";

export type DestinoMenu =
  | { tipo: "rota"; href: string }
  | { tipo: "ancora"; id: string };

export type ItemMenu = {
  rotulo: string;
  destino: DestinoMenu;
};

export function itensMenu(logado: boolean, pagina: PaginaFlui): ItemMenu[] {
  if (logado) {
    return [
      { rotulo: "Início", destino: { tipo: "rota", href: "/" } },
      { rotulo: "Calculadora", destino: { tipo: "rota", href: "/calcular" } },
      { rotulo: "Meus projetos", destino: { tipo: "rota", href: "/projetos" } },
      { rotulo: "Meus relatos", destino: { tipo: "rota", href: "/relatos" } },
      { rotulo: "Minha conta", destino: { tipo: "rota", href: "/conta" } },
    ];
  }
  return [
    { rotulo: "Início", destino: { tipo: "rota", href: "/" } },
    {
      rotulo: "Calculadora",
      destino:
        pagina === "inicio" || pagina === "calcular"
          ? { tipo: "ancora", id: "calculadora" }
          : { tipo: "rota", href: "/#calculadora" },
    },
    {
      rotulo: "Lista de espera",
      destino:
        pagina === "inicio"
          ? { tipo: "ancora", id: "waitlist" }
          : { tipo: "rota", href: "/#waitlist" },
    },
  ];
}

// Depois de entrar ou criar a conta (com sessão), o destino é sempre a
// página da conta — mesmo quando a entrada aconteceu no meio de salvar um
// projeto ou enviar um relato. Nesses casos a ação pendente é concluída
// antes da navegação, para nada se perder.
export function destinoPosLogin(): string {
  return "/conta";
}

// Âncoras da época em que tudo morava na landing page.
export function rotaAncoraAntiga(hash: string): string | null {
  switch (hash.replace(/^#/, "")) {
    case "projetos":
      return "/projetos";
    case "relatos":
      return "/relatos";
    case "conta":
    case "minha-conta":
      return "/conta";
    default:
      return null;
  }
}

export function paginaEhPrivada(pagina: PaginaFlui): boolean {
  return pagina === "projetos" || pagina === "relatos" || pagina === "conta";
}
