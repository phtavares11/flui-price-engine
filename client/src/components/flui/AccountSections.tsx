// Páginas da área do usuário (Fase C): /projetos, /relatos e /conta.
//
// São as mesmas seções e cartões que antes moravam empilhados no fim da
// landing page, agora cada uma com endereço próprio. O visual é o mesmo;
// o que muda é a organização. Sem conta, cada página convida a entrar sem
// quebrar — e depois de entrar a pessoa cai em /conta, como decidido.

import { ArrowRight, ArrowUpRight, CircleUserRound, FilePlus2, Info, LogOut, Trash2 } from "lucide-react";
import { Link } from "wouter";
import { AVISO_SEM_SUPABASE, supabaseConfigurado } from "@/lib/supabase";
import type { PaginaFlui } from "@/lib/navegacao";
import type { Profile, SavedProject, SavedReport } from "@/lib/flui-data";
import {
  clienteLabels,
  formatCurrency,
  formatDate,
  formatHours,
  materialLabels,
  motionLabels,
  roteiroLabels,
} from "./flui-format";

type AccountSectionsProps = {
  pagina: Exclude<PaginaFlui, "inicio" | "calcular">;
  authUser: { id: string; email: string; nome: string | null; papel: string | null } | null;
  profile: Profile | null;
  projects: SavedProject[];
  reports: SavedReport[];
  dashboardLoading: boolean;
  deleteConfirm: boolean;
  onOpenProfile: (mode: "entrar" | "cadastrar") => void;
  onNovoProjeto: () => void;
  onRelatar: () => void;
  onAbrirProjeto: (project: SavedProject) => void;
  onLogout: () => void;
  onDeleteData: () => void;
};

const papelLabels: Record<string, string> = {
  contratante: "Contratante",
  prestador: "Prestador",
};

export default function AccountSections({
  pagina,
  authUser,
  profile,
  projects,
  reports,
  dashboardLoading,
  deleteConfirm,
  onOpenProfile,
  onNovoProjeto,
  onRelatar,
  onAbrirProjeto,
  onLogout,
  onDeleteData,
}: AccountSectionsProps) {
  const titulos = {
    projetos: { indice: "MEUS PROJETOS", kicker: "SEU ARQUIVO DE ESTIMATIVAS", titulo: <>Projetos<br /><em>feitos.</em></> },
    relatos: { indice: "MEUS RELATOS", kicker: "RELATOS PRIVADOS", titulo: <>Preços reais<br /><em>relatados.</em></> },
    conta: { indice: "MINHA CONTA", kicker: "SEUS DADOS NA FLUI", titulo: <>Sua conta<br /><em>FLUI.</em></> },
  }[pagina];

  const nome = profile?.nome || authUser?.nome || null;
  const papel = profile?.papel || authUser?.papel || null;

  return (
    <section className="projects-section section-pad account-page">
      <div className="section-index"><span>01</span><span>{titulos.indice}</span></div>
      <div className="projects-header">
        <div><p className="kicker">{titulos.kicker}</p><h2>{titulos.titulo}</h2></div>
        <div className="projects-header-right">
          {authUser ? (
            pagina === "projetos" ? (
              <><div className="project-count"><strong>{projects.length.toString().padStart(2, "0")}</strong><span>projetos<br />calculados</span></div><button className="primary-button" onClick={onNovoProjeto}><FilePlus2 size={17} />Novo projeto</button></>
            ) : pagina === "relatos" ? (
              <><div className="project-count"><strong>{reports.length.toString().padStart(2, "0")}</strong><span>relatos<br />privados</span></div><button className="primary-button" onClick={onRelatar}><FilePlus2 size={17} />Relatar projeto</button></>
            ) : (
              <div className="project-count"><strong>{projects.length.toString().padStart(2, "0")}</strong><span>projetos<br />salvos</span></div>
            )
          ) : (
            <><button className="line-button" onClick={() => onOpenProfile("entrar")}><CircleUserRound size={17} />Entrar</button><button className="primary-button" onClick={() => onOpenProfile("cadastrar")}>Criar conta</button></>
          )}
        </div>
      </div>

      {!supabaseConfigurado && <div className="transparency-note"><Info size={18} /><p>{AVISO_SEM_SUPABASE}</p></div>}

      {!authUser ? (
        <div className="projects-empty">
          <div className="empty-number">00</div>
          <div>
            <h3>Entre para ver esta página.</h3>
            <p>
              {pagina === "projetos" && "Seus projetos salvos ficam na sua conta, acessíveis de qualquer dispositivo. A calculadora continua livre, sem conta."}
              {pagina === "relatos" && "Seus relatos são privados: só você e a FLUI veem. Entre para ver os que já enviou e relatar novos preços reais."}
              {pagina === "conta" && "Entre para ver seus dados, quantos projetos e relatos você tem e gerenciar sua conta."}
            </p>
            <button className="line-button" onClick={() => onOpenProfile("entrar")}>Entrar na minha conta<ArrowRight size={17} /></button>
          </div>
        </div>
      ) : pagina === "projetos" ? (
        projects.length > 0 ? (
          <div className="projects-grid">
            {projects.map((project, index) => (
              <article className="project-card" key={project.id}>
                <div className="project-card-top"><span>{(index + 1).toString().padStart(2, "0")}</span><span>{formatDate(project.createdAt)}</span></div>
                <h3>{project.title}</h3>
                <p className="project-duration">{project.answers.duracaoMinutos} MIN · YOUTUBE · ≈ {formatHours(project.result.horas.central)}</p>
                <dl>
                  <div><dt>Material</dt><dd>{materialLabels[project.answers.material]}</dd></div>
                  <div><dt>Roteiro</dt><dd>{roteiroLabels[project.answers.roteiro]}</dd></div>
                  <div><dt>Motion</dt><dd>{motionLabels[project.answers.motion]}</dd></div>
                  <div><dt>Cliente</dt><dd>{clienteLabels[project.answers.cliente]}</dd></div>
                </dl>
                <div className="project-card-bottom">
                  <div><span>Economia</span><strong>{formatCurrency(project.result.precos.economia)}</strong></div>
                  <div><span>Equilíbrio</span><strong>{formatCurrency(project.result.precos.equilibrio)}</strong></div>
                  <div><span>Experiência</span><strong>{formatCurrency(project.result.precos.experiencia)}</strong></div>
                </div>
                <button className="project-more" onClick={() => onAbrirProjeto(project)}>Ver mais <ArrowUpRight size={16} /></button>
              </article>
            ))}
          </div>
        ) : (
          <div className="projects-empty">
            <div className="empty-number">00</div>
            <div>
              <h3>Seu arquivo começa aqui.</h3>
              <p>{dashboardLoading ? "Carregando seus projetos…" : "Depois de calcular, salve uma estimativa para consultar o escopo e a faixa novamente — de qualquer dispositivo, com a sua conta."}</p>
              <button className="line-button" onClick={onNovoProjeto}>Calcular primeiro projeto<ArrowRight size={17} /></button>
            </div>
          </div>
        )
      ) : pagina === "relatos" ? (
        <div className="dashboard-reports account-reports">
          <p>Quase um fórum fechado: só você e a FLUI veem estes relatos. Eles calibram o motor sem expor ninguém.</p>
          {reports.length > 0 ? (
            <ul className="reports-list">
              {reports.map((report) => (
                <li key={report.id}>
                  <strong>{formatCurrency(report.precoReal)}</strong>
                  <span>{formatDate(report.criadoEm)} · {report.modeloVersao}</span>
                  {report.comentario && <p>{report.comentario}</p>}
                </li>
              ))}
            </ul>
          ) : (
            <p>{dashboardLoading ? "Carregando seus relatos…" : "Nenhum relato ainda. Calcule uma estimativa e, no resultado, use “Relatar projeto” para contar quanto um projeto parecido custou de verdade."}</p>
          )}
        </div>
      ) : (
        <div className="account-data">
          <dl className="detail-list account-detail-list">
            <div><dt>Nome</dt><dd>{nome || "Não informado"}</dd></div>
            <div><dt>E-mail</dt><dd>{authUser.email}</dd></div>
            {papel && <div><dt>Você está como</dt><dd>{papelLabels[papel] ?? papel}</dd></div>}
            <div><dt>Projetos salvos</dt><dd>{dashboardLoading ? "…" : projects.length}</dd></div>
            <div><dt>Relatos enviados</dt><dd>{dashboardLoading ? "…" : reports.length}</dd></div>
          </dl>
          <p className="account-data-note">
            Projetos e relatos ficam no menu, a um clique de qualquer página — e acessíveis de
            qualquer dispositivo com a sua conta.
          </p>
          <div className="account-actions-row">
            <button className="line-button" onClick={onLogout}><LogOut size={16} />Sair da conta</button>
          </div>
          <div className="account-danger">
            <button className="danger-button" onClick={onDeleteData}>
              <Trash2 size={16} />
              {deleteConfirm ? "Confirmar: apagar meus dados" : "Apagar meus dados"}
            </button>
            <p>
              Apaga seus projetos, relatos e perfil e encerra a sessão. A remoção definitiva da
              conta de acesso é concluída pela FLUI no painel do provedor — detalhes na{" "}
              <Link href="/privacidade">Política de Privacidade</Link>.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
