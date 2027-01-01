// Seções de conteúdo aprovadas pelo Paulo em 2027-01-01, abaixo da dobra:
// "Entenda a FLUI" na home e "Como funciona o cálculo" em /calcular.
// Os textos vivem em shared/conteudo-paginas.mjs, fonte única também do
// texto legível sem JavaScript gerado em scripts/gerar-rotas-seo.mjs.
import { Fragment, type ReactNode } from "react";
import { ArrowRight, ChevronDown } from "lucide-react";
import {
  CONTEUDO_CALCULAR,
  CONTEUDO_HOME,
  EXEMPLOS,
  EXEMPLOS_INTRO,
  EXEMPLOS_NOTA,
  FAQ_CALCULAR,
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
  return (
    <section id="entenda-a-flui" className="conteudo-section section-pad">
      <div className="section-index">
        <span>{numero}</span>
        <span>ENTENDA A FLUI</span>
      </div>
      <div className="conteudo-cabecalho">
        <p className="kicker">ENTENDA A FLUI</p>
        <h2>
          Preço justo não nasce de um chute. <em>Nasce do escopo.</em>
        </h2>
      </div>
      <GradeSecoes secoes={CONTEUDO_HOME} />
      <button className="primary-button conteudo-cta" onClick={onCalcular}>
        Calcular o valor do meu projeto <ArrowRight size={18} />
      </button>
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

      <div className="conteudo-subsecao">
        <h3 className="conteudo-subtitulo">Perguntas frequentes</h3>
        <div className="faq-lista">
          {FAQ_CALCULAR.map((item) => (
            <details className="faq-item" key={item.pergunta}>
              <summary>
                <span>{item.pergunta}</span>
                <ChevronDown size={18} aria-hidden="true" />
              </summary>
              <p>{comNegrito(item.resposta)}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
