// Seções de conteúdo aprovadas pelo Paulo em 2027-01-01, abaixo da dobra:
// "Entenda a FLUI" em carrossel de etapas na home, "Como funciona o cálculo"
// em /calcular e o FAQ expandido em /faq.
// Os textos vivem em shared/conteudo-paginas.mjs, fonte única também do
// texto legível sem JavaScript gerado em scripts/gerar-rotas-seo.mjs.
import { Fragment, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Link } from "wouter";
import {
  CONTEUDO_CALCULAR,
  CONTEUDO_HOME,
  EXEMPLOS,
  EXEMPLOS_INTRO,
  EXEMPLOS_NOTA,
  type BlocoConteudo,
  type SecaoConteudo,
} from "@shared/conteudo-paginas.mjs";

// Única marcação inline dos textos: **negrito**.
function comNegrito(texto: string): ReactNode {
  return texto.split("**").map((parte, indice) =>
    indice % 2 === 1 ? (
      <strong key={indice}>{parte}</strong>
    ) : (
      <Fragment key={indice}>{parte}</Fragment>
    )
  );
}

function Blocos({ blocos }: { blocos: BlocoConteudo[] }) {
  return (
    <>
      {blocos.map((bloco, indice) =>
        bloco.tipo === "lista" ? (
          <ul className="conteudo-lista" key={indice}>
            {bloco.itens.map((item) => (
              <li key={item}>{comNegrito(item)}</li>
            ))}
          </ul>
        ) : (
          <p key={indice}>{comNegrito(bloco.texto)}</p>
        )
      )}
    </>
  );
}

function GradeSecoes({ secoes }: { secoes: SecaoConteudo[] }) {
  return (
    <div className="conteudo-grade">
      {secoes.map((secao, indice) => (
        <article className="conteudo-bloco" key={secao.titulo}>
          <span className="conteudo-numero" aria-hidden="true">
            {String(indice + 1).padStart(2, "0")}
          </span>
          <h3>{secao.titulo}</h3>
          <Blocos blocos={secao.blocos} />
        </article>
      ))}
    </div>
  );
}

export function EntendaAFlui({
  numero,
  onCalcular,
}: {
  numero: string;
  onCalcular: () => void;
}) {
  const trilho = useRef<HTMLDivElement>(null);
  const [etapa, setEtapa] = useState(0);
  const total = CONTEUDO_HOME.length;

  function irPara(indice: number) {
    const el = trilho.current;
    if (!el) return;
    const alvo = Math.max(0, Math.min(total - 1, indice));
    const card = el.children[alvo] as HTMLElement | undefined;
    if (card) {
      el.scrollTo({ left: card.offsetLeft - el.offsetLeft, behavior: "smooth" });
    }
    setEtapa(alvo);
  }

  function aoRolar() {
    const el = trilho.current;
    if (!el) return;
    let maisProximo = 0;
    let menorDistancia = Infinity;
    Array.from(el.children).forEach((filho, indice) => {
      const distancia = Math.abs(
        (filho as HTMLElement).offsetLeft - el.offsetLeft - el.scrollLeft
      );
      if (distancia < menorDistancia) {
        menorDistancia = distancia;
        maisProximo = indice;
      }
    });
    setEtapa(maisProximo);
  }

  return (
    <section id="entenda-a-flui" className="conteudo-section section-pad">
      <div className="section-index">
        <span>{numero}</span>
        <span>ENTENDA A FLUI</span>
      </div>
      <div className="conteudo-cabecalho conteudo-cabecalho-carrossel">
        <p className="kicker">ENTENDA A FLUI</p>
        <h2>
          Preço justo não nasce de um chute. <em>Nasce do escopo.</em>
        </h2>
        <p className="conteudo-carrossel-dica">
          Cinco etapas curtas: arraste para o lado ou use as setas.
        </p>
      </div>

      <div
        className="conteudo-carrossel"
        role="region"
        aria-roledescription="carrossel"
        aria-label="Entenda a FLUI em cinco etapas"
      >
        <div
          className="conteudo-carrossel-trilho"
          ref={trilho}
          onScroll={aoRolar}
          tabIndex={0}
          aria-label="Etapas: use as setas do teclado ou arraste para navegar"
        >
          {CONTEUDO_HOME.map((secao, indice) => (
            <article
              className="conteudo-carrossel-card"
              key={secao.titulo}
              role="group"
              aria-roledescription="etapa"
              aria-label={`Etapa ${indice + 1} de ${total}: ${secao.titulo}`}
            >
              <span className="conteudo-numero" aria-hidden="true">
                {String(indice + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
              </span>
              <h3>{secao.titulo}</h3>
              <Blocos blocos={secao.blocos} />
            </article>
          ))}
        </div>

        <div className="conteudo-carrossel-controles">
          <button
            type="button"
            className="conteudo-carrossel-seta"
            onClick={() => irPara(etapa - 1)}
            disabled={etapa === 0}
            aria-label="Etapa anterior"
          >
            <ArrowLeft size={18} aria-hidden="true" />
          </button>
          <div className="conteudo-carrossel-indicadores">
            {CONTEUDO_HOME.map((secao, indice) => (
              <button
                type="button"
                key={secao.titulo}
                className={indice === etapa ? "ativo" : ""}
                onClick={() => irPara(indice)}
                aria-label={`Ir para a etapa ${indice + 1}: ${secao.titulo}`}
                aria-current={indice === etapa ? "true" : undefined}
              />
            ))}
          </div>
          <button
            type="button"
            className="conteudo-carrossel-seta"
            onClick={() => irPara(etapa + 1)}
            disabled={etapa === total - 1}
            aria-label="Próxima etapa"
          >
            <ArrowRight size={18} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="conteudo-resumo-acoes">
        <button className="primary-button" onClick={onCalcular}>
          Calcular o valor do meu projeto <ArrowRight size={18} />
        </button>
        <Link href="/calcular#como-funciona" className="line-button">
          Como funciona o cálculo
        </Link>
        <Link href="/faq" className="line-button">
          Perguntas frequentes
        </Link>
      </div>
    </section>
  );
}

export function ComoFuncionaOCalculo({ numero }: { numero: string }) {
  return (
    <section id="como-funciona" className="conteudo-section section-pad">
      <div className="section-index">
        <span>{numero}</span>
        <span>METODOLOGIA</span>
      </div>
      <div className="conteudo-cabecalho">
        <p className="kicker">METODOLOGIA</p>
        <h2>Como funciona o cálculo</h2>
      </div>
      <GradeSecoes secoes={CONTEUDO_CALCULAR} />

      <div className="conteudo-subsecao">
        <h3 className="conteudo-subtitulo">Exemplos práticos</h3>
        <p className="conteudo-intro">{comNegrito(EXEMPLOS_INTRO)}</p>
        <div className="exemplos-grade">
          {EXEMPLOS.map((exemplo) => (
            <article className="exemplo-card" key={exemplo.titulo}>
              <h4>{exemplo.titulo}</h4>
              <Blocos blocos={exemplo.blocos} />
            </article>
          ))}
        </div>
        <p className="conteudo-nota">{comNegrito(EXEMPLOS_NOTA)}</p>
      </div>

      <div className="conteudo-subsecao conteudo-faq-link">
        <h3 className="conteudo-subtitulo">Ficou alguma dúvida?</h3>
        <p className="conteudo-intro">
          Prazo, urgência, confiança, pacotes, motion, revisões e como usar a
          estimativa dos dois lados — reunimos as respostas na página de
          perguntas frequentes.
        </p>
        <Link href="/faq" className="line-button">
          Ver perguntas frequentes <ArrowRight size={16} />
        </Link>
      </div>
    </section>
  );
}
