// Páginas da área do usuário (Fase C): /projetos, /relatos e /conta.
//
// São as mesmas seções e cartões que antes moravam empilhados no fim da
// landing page, agora cada uma com endereço próprio. O visual é o mesmo;
// o que muda é a organização. Sem conta, cada página convida a entrar sem
// quebrar — e depois de entrar a pessoa cai em /conta, como decidido.

import { useState } from "react";
import { ArrowRight, ArrowUpRight, CircleUserRound, FilePlus2, Info, LogOut, Pencil, Trash2 } from "lucide-react";
import { Link } from "wouter";
import AparenciaControl from "./AparenciaControl";
import { AVISO_SEM_SUPABASE, supabaseConfigurado } from "@/lib/supabase";
import type { PaginaFlui } from "@/lib/navegacao";
import { previasRecentes, type Papel, type Profile, type SavedProject, type SavedReport, type WaitlistEstado } from "@/lib/flui-data";
import {
  clienteCurtoLabels,
  clienteLabels,
  formatCurrency,
  formatDate,
  legendaLabels,
  materialLabels,
  motionLabels,
  origemCurtoLabels,
  resumoProjeto,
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
  waitlistEstado: WaitlistEstado | null;
  waitlistStatus: "carregando" | "pronto" | "indisponivel";
  onOpenProfile: (mode: "entrar" | "cadastrar") => void;
  onNovoProjeto: () => void;
  onRelatar: () => void;
  onAbrirProjeto: (project: SavedProject) => void;
  onRenomearProjeto: (project: SavedProject) => void;
  onLogout: () => void;
  onDeleteData: (sairDaLista: boolean) => void;
  onEntrarLista: (papel: Papel) => Promise<boolean>;
  onTrocarPapelLista: (papel: Papel) => Promise<boolean>;
  onSairLista: () => Promise<boolean>;
};

const papelLabels: Record<string, string> = {
  contratante: "Contratante",
  prestador: "Prestador",
};

// Card em formato de pasta da página /conta (pedido do Paulo, 2026-12-17):
// ocupa o espaço em branco ao lado dos dados, com quantidade e prévia dos
// itens recentes. Pasta desenhada em CSS com a identidade FLUI — aba,
// corpo e "papéis" de prévia — sem copiar a imagem de referência.
type FolderPreview = { id: string; titulo: string; detalhe: string };

function FolderCard({
  href,
  variante,
  kicker,
  titulo,
  quantidade,
  unidade,
  previas,
  vazio,
  carregando,
  ariaLabel,
}: {
  href: string;
  variante: "projetos" | "relatos";
  kicker: string;
  titulo: string;
  quantidade: number;
  unidade: [string, string];
  previas: FolderPreview[];
  vazio: string;
  carregando: boolean;
  ariaLabel: string;
}) {
  return (
    <Link href={href} className={`folder-card folder-card-${variante}`} aria-label={ariaLabel}>
      <span className="folder-tab" aria-hidden="true" />
      <span className="folder-body">
        <span className="folder-head">
          <span className="folder-head-text">
            <span className="folder-kicker">{kicker}</span>
            <span className="folder-title">{titulo}</span>
          </span>
          <span className="folder-count">
            <strong>{carregando ? "…" : quantidade.toString().padStart(2, "0")}</strong>
            <span>{quantidade === 1 ? unidade[0] : unidade[1]}</span>
          </span>
        </span>
        {carregando ? (
          <span className="folder-empty">Carregando seu arquivo…</span>
        ) : previas.length > 0 ? (
          <span className="folder-previews">
            {previas.map((previa) => (
              <span className="folder-paper" key={previa.id}>
                <strong>{previa.titulo}</strong>
                <span>{previa.detalhe}</span>
              </span>
            ))}
          </span>
        ) : (
          <span className="folder-empty">{vazio}</span>
        )}
        <span className="folder-foot">
          Abrir pasta <ArrowUpRight size={15} aria-hidden="true" />
        </span>
      </span>
    </Link>
  );
}

export default function AccountSections({
  pagina,
  authUser,
  profile,
  projects,
  reports,
  dashboardLoading,
  deleteConfirm,
  waitlistEstado,
  waitlistStatus,
  onOpenProfile,
  onNovoProjeto,
  onRelatar,
  onAbrirProjeto,
  onRenomearProjeto,
  onLogout,
  onDeleteData,
  onEntrarLista,
  onTrocarPapelLista,
  onSairLista,
}: AccountSectionsProps) {
  const [listaPapel, setListaPapel] = useState<Papel>("contratante");
  const [listaConsentimento, setListaConsentimento] = useState(false);
  const [listaEntrando, setListaEntrando] = useState(false);
  const [listaConfirmandoSaida, setListaConfirmandoSaida] = useState(false);
  const [listaBusy, setListaBusy] = useState(false);
  const [listaErro, setListaErro] = useState("");
  const [apagarSairLista, setApagarSairLista] = useState(false);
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
            ) : null /* Na conta, as quantidades moram nos cards-pasta abaixo. */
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
                <p className="project-duration">{resumoProjeto(project)}</p>
                <dl>
                  <div><dt>Material</dt><dd>{materialLabels[project.answers.material]}</dd></div>
                  {project.answers.categoria === "videos-curtos" ? (
                    <>
                      <div><dt>Origem</dt><dd>{origemCurtoLabels[project.answers.origem]}</dd></div>
                      <div><dt>Legenda</dt><dd>{legendaLabels[project.answers.legenda]}</dd></div>
                      <div><dt>Cliente</dt><dd>{clienteCurtoLabels[project.answers.cliente]}</dd></div>
                    </>
                  ) : (
                    <>
                      <div><dt>Roteiro</dt><dd>{roteiroLabels[project.answers.roteiro]}</dd></div>
                      <div><dt>Motion</dt><dd>{motionLabels[project.answers.motion]}</dd></div>
                      <div><dt>Cliente</dt><dd>{clienteLabels[project.answers.cliente]}</dd></div>
                    </>
                  )}
                </dl>
                <div className="project-card-bottom">
                  <div><span>Economia</span><strong>{formatCurrency(project.result.precos.economia)}</strong></div>
                  <div><span>Equilíbrio</span><strong>{formatCurrency(project.result.precos.equilibrio)}</strong></div>
                  <div><span>Experiência</span><strong>{formatCurrency(project.result.precos.experiencia)}</strong></div>
                </div>
                <div className="project-card-actions">
                  <button className="project-more" onClick={() => onRenomearProjeto(project)} aria-label={`Renomear ${project.title}`}><Pencil size={15} /> Renomear</button>
                  <button className="project-more" onClick={() => onAbrirProjeto(project)}>Ver mais <ArrowUpRight size={16} /></button>
                </div>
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
        <div className="account-layout">
          <div className="account-data">
            <dl className="detail-list account-detail-list">
              <div><dt>Nome</dt><dd>{nome || "Não informado"}</dd></div>
              <div><dt>E-mail</dt><dd>{authUser.email}</dd></div>
              {papel && <div><dt>Você está como</dt><dd>{papelLabels[papel] ?? papel}</dd></div>}
            </dl>
            <p className="account-data-note">
              Seu arquivo fica na sua conta, acessível de qualquer dispositivo. Abra uma pasta
              ou use o menu, a um clique de qualquer página.
            </p>
            <div className="account-settings">
              <p className="kicker">CONFIGURAÇÕES</p>
              <AparenciaControl variante="conta" />
            </div>
                        <div className="account-waitlist">
              <p className="kicker">LISTA DE ESPERA</p>
              {waitlistStatus === "carregando" ? (
                <p>Conferindo sua lista de espera…</p>
              ) : waitlistStatus === "indisponivel" ? (
                <p>Não conseguimos conferir sua lista agora. Sua conta, projetos e relatos continuam como estão; tente de novo em instantes.</p>
              ) : waitlistEstado ? (
                <>
                  <p>Você está na lista como {papelLabels[waitlistEstado.papel]?.toLowerCase()}. Avisaremos {waitlistEstado.email} quando a próxima etapa abrir.</p>
                  {papel && papel !== waitlistEstado.papel && (
                    <p>Na sua conta você está como {papelLabels[papel]?.toLowerCase()}. Na lista de espera, entrou como {papelLabels[waitlistEstado.papel]?.toLowerCase()}. São registros separados; você pode manter assim ou trocar o papel da lista.</p>
                  )}
                  <div className="role-toggle account-role-toggle" aria-label="Papel na lista de espera">
                    <button className={waitlistEstado.papel === "contratante" ? "active" : ""} type="button" disabled={listaBusy} onClick={() => void (async () => { setListaBusy(true); setListaErro(""); const ok = await onTrocarPapelLista("contratante"); if (!ok) setListaErro("Não foi possível trocar o papel agora."); setListaBusy(false); })()}>Contratante</button>
                    <button className={waitlistEstado.papel === "prestador" ? "active" : ""} type="button" disabled={listaBusy} onClick={() => void (async () => { setListaBusy(true); setListaErro(""); const ok = await onTrocarPapelLista("prestador"); if (!ok) setListaErro("Não foi possível trocar o papel agora."); setListaBusy(false); })()}>Prestador</button>
                  </div>
                  {listaErro && <p className="form-error" role="alert">{listaErro}</p>}
                  {listaConfirmandoSaida ? (
                    <div className="account-waitlist-confirm">
                      <strong>Sair da lista de espera?</strong>
                      <p>Você deixa de receber o aviso de abertura neste e-mail. Sua conta, projetos e relatos continuam como estão.</p>
                      <div className="account-waitlist-actions">
                        <button className="draft-reset-button" type="button" onClick={() => setListaConfirmandoSaida(false)}>Continuar na lista</button>
                        <button className="back-link" type="button" disabled={listaBusy} onClick={() => void (async () => { setListaBusy(true); const ok = await onSairLista(); if (ok) setListaConfirmandoSaida(false); else setListaErro("Não foi possível sair da lista agora."); setListaBusy(false); })()}>Sair da lista</button>
                      </div>
                    </div>
                  ) : (
                    <button className="back-link" type="button" onClick={() => setListaConfirmandoSaida(true)}>Sair da lista</button>
                  )}
                </>
              ) : (
                <>
                  <p>Você ainda não entrou na lista da próxima etapa. Entrar é opcional e não muda sua conta, projetos ou relatos.</p>
                  {listaEntrando ? (
                    <form onSubmit={(event) => { event.preventDefault(); if (!listaConsentimento) { setListaErro("Para entrar na lista, é preciso aceitar o uso do seu e-mail conforme a Política de Privacidade."); return; } void (async () => { setListaBusy(true); setListaErro(""); const ok = await onEntrarLista(listaPapel); if (ok) { setListaEntrando(false); setListaConsentimento(false); } else setListaErro("Não foi possível entrar na lista agora. Tente de novo em instantes."); setListaBusy(false); })(); }}>
                      <p>Usaremos o e-mail da sua conta: {authUser.email}. De que lado você está nessa próxima etapa?</p>
                      <div className="role-toggle account-role-toggle">
                        <button className={listaPapel === "contratante" ? "active" : ""} type="button" onClick={() => setListaPapel("contratante")}>Contratante</button>
                        <button className={listaPapel === "prestador" ? "active" : ""} type="button" onClick={() => setListaPapel("prestador")}>Prestador</button>
                      </div>
                      <label className="waitlist-consent"><input type="checkbox" checked={listaConsentimento} onChange={(event) => setListaConsentimento(event.target.checked)} /><span>Aceito que a FLUI guarde meu e-mail para avisar sobre o lançamento, conforme a <Link href="/privacidade">Política de Privacidade</Link>.</span></label>
                      {listaErro && <p className="form-error" role="alert">{listaErro}</p>}
                      <div className="account-waitlist-actions">
                        <button className="draft-reset-button" type="submit" disabled={listaBusy}>{listaBusy ? "Entrando…" : "Entrar na lista"}</button>
                        <button className="back-link" type="button" onClick={() => setListaEntrando(false)}>Agora não</button>
                      </div>
                    </form>
                  ) : (
                    <button className="draft-reset-button" type="button" onClick={() => { setListaPapel(papel === "prestador" ? "prestador" : "contratante"); setListaEntrando(true); }}>Entrar na lista</button>
                  )}
                </>
              )}
            </div>
            <div className="account-actions-row">
              <button className="line-button" onClick={onLogout}><LogOut size={16} />Sair da conta</button>
            </div>
            <div className="account-danger">
              <button className="danger-button" onClick={() => onDeleteData(apagarSairLista)}>
                <Trash2 size={16} />
                {deleteConfirm ? "Confirmar: apagar meus dados" : "Apagar meus dados"}
              </button>
              {deleteConfirm && (
                <label className="consent-line account-delete-waitlist">
                  <input type="checkbox" checked={apagarSairLista} onChange={(event) => setApagarSairLista(event.target.checked)} />
                  <span>Também quero sair da lista de espera e deixar de receber o aviso de abertura.</span>
                </label>
              )}
              <p>
                Apaga seus projetos, relatos e perfil e encerra a sessão. {waitlistEstado ? (deleteConfirm ? "Sem marcar a caixa acima, você continua na lista de espera. " : "Apagar os dados não tira você da lista de espera automaticamente. ") : ""}A remoção definitiva da
                conta de acesso é concluída pela FLUI no painel do provedor — detalhes na{" "}
                <Link href="/privacidade">Política de Privacidade</Link>.
              </p>
            </div>
          </div>
          <div className="account-folders">
            <FolderCard
              href="/projetos"
              variante="projetos"
              kicker="ARQUIVO DE ESTIMATIVAS"
              titulo="Meus projetos"
              quantidade={projects.length}
              unidade={["projeto salvo", "projetos salvos"]}
              carregando={dashboardLoading}
              ariaLabel={`Abrir Meus projetos: ${projects.length} ${projects.length === 1 ? "projeto salvo" : "projetos salvos"}`}
              vazio="Nenhum projeto salvo ainda. Calcule uma estimativa e salve para ela morar nesta pasta."
              previas={previasRecentes(projects, (project) => project.createdAt).map((project) => ({
                id: project.id,
                titulo: project.title,
                detalhe: `${formatDate(project.createdAt)} · Equilíbrio ${formatCurrency(project.result.precos.equilibrio)}`,
              }))}
            />
            <FolderCard
              href="/relatos"
              variante="relatos"
              kicker="RELATOS PRIVADOS"
              titulo="Meus relatos"
              quantidade={reports.length}
              unidade={["relato enviado", "relatos enviados"]}
              carregando={dashboardLoading}
              ariaLabel={`Abrir Meus relatos: ${reports.length} ${reports.length === 1 ? "relato enviado" : "relatos enviados"}`}
              vazio="Nenhum relato ainda. Depois de calcular, conte quanto um projeto parecido custou de verdade."
              previas={previasRecentes(reports, (report) => report.criadoEm).map((report) => ({
                id: report.id,
                titulo: formatCurrency(report.precoReal),
                detalhe: report.comentario
                  ? `${formatDate(report.criadoEm)} · ${report.comentario}`
                  : `${formatDate(report.criadoEm)} · Preço real relatado`,
              }))}
            />
          </div>
        </div>
      )}
    </section>
  );
}
