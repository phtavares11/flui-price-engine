// FLUI — Perguntas frequentes, no mesmo design editorial.
// Textos em shared/conteudo-paginas.mjs, fonte única também do HTML
// sem JavaScript gerado para /faq em scripts/gerar-rotas-seo.mjs.
import { Fragment, type ReactNode } from "react";
import { ArrowRight, ChevronDown, Instagram } from "lucide-react";
import { Link } from "wouter";
import { FAQ_GRUPOS } from "@shared/conteudo-paginas.mjs";

const LOGO_IMAGE = "/images/flui-logo.png";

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

export default function Faq() {
  return (
    <main className="flui-page">
      <header className="site-header">
        <Link href="/" className="brand-lockup" aria-label="Voltar ao início">
          <span className="brand-symbol">
            <img src={LOGO_IMAGE} alt="" />
          </span>
        </Link>
        <div className="header-meta">
          <span className="header-rule" />
          <span>PERGUNTAS FREQUENTES</span>
        </div>
      </header>

      <section className="faq-section section-pad">
        <div className="section-index">
          <span>FLUI</span>
          <span>PERGUNTAS FREQUENTES</span>
        </div>
        <div className="faq-cabecalho">
          <p className="kicker">PERGUNTAS FREQUENTES</p>
          <h1>
            Dúvidas de quem <em>precifica.</em>
          </h1>
          <p className="faq-lede">
            Respostas diretas sobre preço, prazo, urgência, confiança, pacotes
            e motion — para quem contrata e para quem cobra. O resultado da
            calculadora é uma estimativa orientativa, com as mesmas regras
            dos dois lados: sem hipervalorizar o mercado e sem desvalorizá-lo.
          </p>
        </div>

        {FAQ_GRUPOS.map((grupo) => (
          <div className="faq-grupo" key={grupo.titulo}>
            <h2 className="faq-grupo-titulo">{grupo.titulo}</h2>
            <div className="faq-lista">
              {grupo.perguntas.map((item) => (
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
        ))}

        <div className="faq-cta">
          <Link href="/calcular" className="primary-button">
            Calcular o valor do meu projeto <ArrowRight size={18} />
          </Link>
          <Link href="/calcular#como-funciona" className="line-button">
            Como funciona o cálculo
          </Link>
        </div>
      </section>

      <footer className="site-footer">
        <div className="footer-brand">
          <span className="brand-symbol">
            <img src={LOGO_IMAGE} alt="" />
          </span>
        </div>
        <p>Clareza para o trabalho criativo.</p>
        <div className="footer-meta">
          <a
            className="footer-social"
            href="https://www.instagram.com/afluibrasil/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Instagram da FLUI: @afluibrasil (abre em nova aba)"
          >
            <Instagram size={14} aria-hidden="true" />
            <span>@afluibrasil</span>
          </a>
          <Link href="/faq">Perguntas frequentes</Link>
          <Link href="/privacidade">Privacidade</Link>
          <span>PRICE ENGINE / MVP</span>
          <span>© 2026 FLUI</span>
        </div>
      </footer>
    </main>
  );
}
