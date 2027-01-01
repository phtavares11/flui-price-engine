// FLUI — Página não encontrada (404), no mesmo design editorial.

import { ArrowLeft, ArrowRight } from "lucide-react";
import { Link } from "wouter";

const LOGO_IMAGE = "/images/flui-logo.png";

export default function NotFound() {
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
          <span>ERRO 404</span>
        </div>
      </header>

      <section className="privacy-section section-pad">
        <div className="section-index">
          <span>FLUI</span>
          <span>PÁGINA NÃO ENCONTRADA</span>
        </div>
        <h1 className="privacy-title">
          Esse endereço
          <br />
          <em>não fluiu.</em>
        </h1>
        <div className="privacy-body">
          <p>
            O endereço que você procurou não existe na FLUI — pode ter sido
            digitado errado ou a página mudou de lugar.
          </p>
          <p>
            <Link href="/" className="line-button">
              <ArrowLeft size={16} aria-hidden /> Voltar ao início
            </Link>
          </p>
          <p>
            <Link href="/calcular" className="primary-button">
              Calcular um projeto <ArrowRight size={16} aria-hidden />
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
