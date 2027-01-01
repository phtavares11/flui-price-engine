// FLUI — Política de Privacidade (LGPD), no mesmo design editorial.

import { ArrowLeft, Instagram } from "lucide-react";
import { Link } from "wouter";

const LOGO_IMAGE = "/images/flui-logo.png";

export default function Privacy() {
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
          <span>PRIVACIDADE · LGPD</span>
        </div>
      </header>

      <section className="privacy-section section-pad">
        <div className="section-index">
          <span>FLUI</span>
          <span>POLÍTICA DE PRIVACIDADE</span>
        </div>
        <h1 className="privacy-title">
          Seus dados,
          <br />
          <em>sem letra miúda.</em>
        </h1>
        <p className="privacy-updated">Última atualização: 1º de janeiro de 2027.</p>

        <div className="privacy-body">
          <h2>O que a FLUI coleta</h2>
          <p>
            A calculadora é livre: estimar um preço não exige conta e não envia suas respostas
            para nenhum servidor. Só coletamos dados quando você escolhe:
          </p>
          <ul>
            <li>
              <strong>Conta:</strong> e-mail, senha (guardada de forma criptografada pelo
              provedor de autenticação), nome e papel (contratante ou prestador), se você
              informar.
            </li>
            <li>
              <strong>Projetos salvos:</strong> as respostas da calculadora e o resultado da
              estimativa que você decidir salvar na sua conta.
            </li>
            <li>
              <strong>Relatos:</strong> o preço real que você relatar e o comentário opcional,
              vinculados à sua conta. Relatos são privados: só você e a equipe da FLUI veem os
              seus.
            </li>
            <li>
              <strong>Lista de espera:</strong> e-mail e papel (contratante ou prestador), com a
              data do seu consentimento e a origem da entrada.
            </li>
          </ul>

          <h2>Para que usamos</h2>
          <ul>
            <li>Manter sua conta e mostrar seus projetos em qualquer dispositivo.</li>
            <li>
              Calibrar o motor de preços com relatos de projetos reais, sempre de forma agregada
              — nenhum relato seu é publicado com seu nome.
            </li>
            <li>Avisar por e-mail sobre a abertura da FLUI, se você entrou na lista de espera.</li>
          </ul>
          <p>Não vendemos seus dados e não usamos para publicidade de terceiros.</p>

          <h2>Onde ficam</h2>
          <p>
            Os dados ficam no Supabase (banco de dados com regras de acesso por usuário: cada
            pessoa só enxerga os próprios projetos e relatos) e o site é hospedado na Vercel.
            E-mails de confirmação e recuperação de senha são enviados pelo provedor de
            autenticação.
          </p>

          <h2>Seus direitos (LGPD)</h2>
          <p>
            Você pode, a qualquer momento: acessar seus dados na sua conta, corrigir informações,
            pedir a exclusão e revogar o consentimento. Na sua área pessoal existe a opção{" "}
            <strong>“Apagar meus dados”</strong>, que remove seus projetos, relatos e perfil e
            encerra a sessão na hora. A remoção definitiva da conta de acesso é concluída pela
            equipe da FLUI no painel do provedor — se quiser esse passo final, ou qualquer outra
            solicitação sobre seus dados, fale com a gente pelo e-mail de contato divulgado no
            site. Na sua conta, você também pode sair da lista de espera quando quiser; sair da
            lista apaga esse registro e não apaga sua conta, projetos ou relatos.
          </p>

          <h2>Conta e lista de espera</h2>
          <p>
            Conta e lista de espera são cadastros separados. Criar conta não coloca você na
            lista, e entrar na lista não cria conta. Se você aceitar os dois com o mesmo e-mail
            confirmado, vinculamos os registros para reconhecer você e evitar duplicidade. Você
            pode sair da lista sem apagar sua conta, e apagar os dados da conta não remove você
            da lista sem a sua escolha expressa. O contador público da lista mostra só o número
            de registros, nunca os e-mails.
          </p>

          <h2>Consentimento</h2>
          <p>
            Cadastro e lista de espera só acontecem com o seu aceite explícito, registrado com
            data e hora. Sem aceite, nada é gravado.
          </p>

          <Link href="/" className="line-button">
            <ArrowLeft size={16} />
            Voltar para a calculadora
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
          <span>PRICE ENGINE / MVP</span>
          <span>© 2026 FLUI</span>
        </div>
      </footer>
    </main>
  );
}
