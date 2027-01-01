export type BlocoConteudo =
  | { tipo: "paragrafo"; texto: string }
  | { tipo: "lista"; itens: string[] };

export interface SecaoConteudo {
  titulo: string;
  blocos: BlocoConteudo[];
}

export interface ExemploConteudo {
  titulo: string;
  blocos: BlocoConteudo[];
}

export interface PerguntaConteudo {
  pergunta: string;
  resposta: string;
}

export interface CartaoHomeConteudo {
  titulo: string;
  rotulo: string;
  texto: string;
}

export const CONTEUDO_HOME: CartaoHomeConteudo[];
export const CONTEUDO_CALCULAR: SecaoConteudo[];
export const EXEMPLOS_INTRO: string;
export const EXEMPLOS: ExemploConteudo[];
export const EXEMPLOS_NOTA: string;
export interface GrupoFaqConteudo {
  titulo: string;
  perguntas: PerguntaConteudo[];
}

export const FAQ_GRUPOS: GrupoFaqConteudo[];
export const FAQ_FLUI: PerguntaConteudo[];
