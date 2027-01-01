// FLUI — Editorial de Precisão (Fase C: arquitetura de UX).
//
// Uma experiência, vários endereços: a landing (/) continua vitrine +
// calculadora livre; quem está logado calcula em /calcular sem voltar à
// landing; projetos, relatos e conta têm páginas próprias. O componente
// da calculadora é o mesmo nos dois lugares — nada de motor duplicado.
// Motor v3 (client/src/lib/pricing): esforço × dificuldade × carga horária.

import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  CircleHelp,
  Clock3,
  FilePlus2,
  Info,
  Instagram,
  Mail,
  Pencil,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  X,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { Link, useLocation } from "wouter";
import { AVISO_SEM_SUPABASE, supabase, supabaseConfigurado } from "@/lib/supabase";
import {
  apagarMeusDados,
  buscarProfile,
  entrarWaitlist,
  entrarWaitlistLogado,
  formatarContadorWaitlist,
  isErroMigracaoWaitlist,
  metadadosWaitlistCadastro,
  sairWaitlist,
  sincronizarMinhaWaitlist,
  trocarPapelWaitlist,
  enviarRelato,
  excluirProjeto,
  garantirProfile,
  isValidEmail,
  listarProjetos,
  listarRelatos,
  mensagemErroAuth,
  migrarProjetosLocais,
  normalizarTituloProjeto,
  renomearProjeto,
  salvarProjeto,
  sugestaoTituloProjeto,
  TITULO_PROJETO_MAX,
  validarTituloProjeto,
  validarCadastro,
  validarWaitlist,
  type Papel,
  type Profile,
  type WaitlistEstado,
  type SavedProject,
  type SavedReport,
} from "@/lib/flui-data";
import {
  destinoPosLogin,
  itensMenu,
  rotaAncoraAntiga,
  type ItemMenu,
  type PaginaFlui,
} from "@/lib/navegacao";
import {
  CHAVE_ACAO_PENDENTE,
  lerAcaoPendente,
  serializarAcaoPendente,
  type AcaoPendente,
} from "@/lib/acao-pendente";
import SiteHeaderMenu from "@/components/flui/SiteHeaderMenu";
import AccountSections from "@/components/flui/AccountSections";
import { ComoFuncionaOCalculo, EntendaAFlui } from "@/components/flui/ConteudoPaginas";
import {
  HERO_IMAGE,
  LOGO_IMAGE,
  YOUTUBE_IMAGE,
  answersFromInput,
  audioLabels,
  brollLabels,
  cadenciaLabels,
  categoriaLabels,
  clienteCurtoLabels,
  cargaLabels,
  clienteLabels,
  confiancaLabels,
  dificuldadeLabels,
  corLabels,
  extraCurtoLabels,
  extraLabels,
  formatCurrency,
  priceLengthClass,
  formatDate,
  formatHours,
  ganchoLabels,
  identidadeLabels,
  initialAnswers,
  isSavedProject,
  legendaLabels,
  materialLabels,
  motionLabels,
  origemCurtoLabels,
  repeticaoLabels,
  roteiroLabels,
  volumeLabels,
  type WizardAnswers,
} from "@/components/flui/flui-format";
import {
  estimarPreco,
  type Categoria,
  type EstimativaInput,
  type EstimativaResult,
  type Extra,
  type ExtraCurto,
} from "@/lib/pricing";
import { toggleChoice, toggleSemPrazo } from "@/lib/wizard-toggle";
import {
  CHAVE_RASCUNHO_WIZARD,
  lerRascunhoWizard,
  rascunhoTemProgresso,
  serializarRascunhoWizard,
} from "@/lib/wizard-rascunho";
import {
  alinharElementoAoTopo,
  deveAlinharWizardNaChegada,
} from "@/lib/wizard-scroll";

// 0 = intro, 1–7 = wizard (curtos usa 1–6), 8 = processando, 9 = resultado
type Step = number;

type EstadoInicialWizard = {
  step: Step;
  answers: WizardAnswers;
  result: EstimativaResult | null;
  lastInput: EstimativaInput | null;
  origemProjetoSalvo: boolean;
  rascunhoRestaurado: boolean;
};

const CHAVE_RESULTADO_ABERTO = "flui-abrir-resultado";

function estadoInicialWizard(pagina: PaginaFlui): EstadoInicialWizard {
  const vazio: EstadoInicialWizard = {
    step: 0,
    answers: initialAnswers,
    result: null,
    lastInput: null,
    origemProjetoSalvo: false,
    rascunhoRestaurado: false,
  };
  if (pagina !== "inicio" && pagina !== "calcular") return vazio;
  try {
    // Projeto salvo aberto tem precedência nesta aba e não apaga o rascunho
    // anterior só por ser visualizado.
    if (pagina === "calcular") {
      const brutoSalvo = window.sessionStorage.getItem(CHAVE_RESULTADO_ABERTO);
      if (brutoSalvo) {
        const salvo: unknown = JSON.parse(brutoSalvo);
        if (isSavedProject(salvo)) {
          return {
            step: 9,
            answers: answersFromInput(salvo.answers),
            result: salvo.result,
            lastInput: salvo.answers,
            origemProjetoSalvo: true,
            rascunhoRestaurado: false,
          };
        }
        window.sessionStorage.removeItem(CHAVE_RESULTADO_ABERTO);
      }
    }
    const bruto = window.localStorage.getItem(CHAVE_RASCUNHO_WIZARD);
    const rascunho = lerRascunhoWizard(bruto);
    if (!rascunho) {
      if (bruto) window.localStorage.removeItem(CHAVE_RASCUNHO_WIZARD);
      return vazio;
    }
    const step = rascunho.step === 8 ? 9 : rascunho.step;
    return {
      step,
      answers: rascunho.answers,
      // Recalcula com o motor atual: resultado guardado não vira verdade velha
      // nem aceita preço adulterado no armazenamento local.
      result:
        step === 9 && rascunho.lastInput
          ? estimarPreco(rascunho.lastInput)
          : null,
      lastInput: step === 9 ? rascunho.lastInput : null,
      origemProjetoSalvo: false,
      rascunhoRestaurado: true,
    };
  } catch {
    return vazio;
  }
}

type ChoiceOption<T extends string> = { value: T; label: string; detail: string };

function ChoiceGroup<T extends string>({
  subtitle,
  options,
  selected,
  onSelect,
}: {
  subtitle: string;
  options: ChoiceOption<T>[];
  selected: T | undefined;
  onSelect: (value: T | undefined) => void;
}) {
  return (
    <div className="question-group">
      <p className="question-subtitle">{subtitle}</p>
      <div className="choice-stack choice-stack-compact">
        {options.map((option, index) => (
          <button
            key={option.value}
            type="button"
            className={`text-choice ${selected === option.value ? "selected" : ""}`}
            onClick={() => onSelect(toggleChoice(selected, option.value))}
            aria-pressed={selected === option.value}
          >
            <span className="text-choice-number">0{index + 1}</span>
            <span>
              <strong>{option.label}</strong>
              <small>{option.detail}</small>
            </span>
            <span className="choice-check">
              {selected === option.value ? <Check size={16} /> : <ArrowRight size={16} />}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

type AuthUser = { id: string; email: string; nome: string | null; papel: string | null };

function toAuthUser(user: { id: string; email?: string; user_metadata?: Record<string, unknown> } | null | undefined): AuthUser | null {
  if (!user) return null;
  const nome = user.user_metadata?.nome;
  const papel = user.user_metadata?.papel;
  return {
    id: user.id,
    email: user.email ?? "",
    nome: typeof nome === "string" && nome.trim() ? nome : null,
    papel: typeof papel === "string" && papel ? papel : null,
  };
}

export default function FluiExperience({ pagina }: { pagina: PaginaFlui }) {
  const [, navigate] = useLocation();
  const [estadoInicial] = useState(() => estadoInicialWizard(pagina));
  const [menuOpen, setMenuOpen] = useState(false);
  const [step, setStep] = useState<Step>(estadoInicial.step);
  const [answers, setAnswers] = useState<WizardAnswers>(estadoInicial.answers);
  const [result, setResult] = useState<EstimativaResult | null>(estadoInicial.result);
  const [lastInput, setLastInput] = useState<EstimativaInput | null>(estadoInicial.lastInput);
  const [origemProjetoSalvo, setOrigemProjetoSalvo] = useState(estadoInicial.origemProjetoSalvo);
  const [rascunhoRestaurado, setRascunhoRestaurado] = useState(estadoInicial.rascunhoRestaurado);
  const [howItWorksOpen, setHowItWorksOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportSent, setReportSent] = useState(false);
  const [waitlistRole, setWaitlistRole] = useState<"contratante" | "prestador">("contratante");
  const [waitlistEmail, setWaitlistEmail] = useState("");
  const [waitlistSent, setWaitlistSent] = useState(false);
  const [waitlistOutcome, setWaitlistOutcome] = useState<"novo" | "duplicado" | null>(null);
  const [waitlistConviteDispensado, setWaitlistConviteDispensado] = useState(false);
  const [waitlistError, setWaitlistError] = useState("");
  const [waitlistCount, setWaitlistCount] = useState<number | null>(null);
  const [minhaWaitlist, setMinhaWaitlist] = useState<WaitlistEstado | null>(null);
  const [minhaWaitlistStatus, setMinhaWaitlistStatus] = useState<"carregando" | "pronto" | "indisponivel">("carregando");
  const [profileOpen, setProfileOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"entrar" | "cadastrar" | "recuperar" | "nova-senha">("entrar");
  const [profileName, setProfileName] = useState("");
  const [profileEmail, setProfileEmail] = useState("");
  const [profilePassword, setProfilePassword] = useState("");
  const [profileRole, setProfileRole] = useState<Papel>("contratante");
  const [profileConsent, setProfileConsent] = useState(false);
  const [profileWaitlistConsent, setProfileWaitlistConsent] = useState(false);
  const [profileTitle, setProfileTitle] = useState("");
  const [saveOpen, setSaveOpen] = useState(false);
  const [saveBusy, setSaveBusy] = useState(false);
  const [renameProject, setRenameProject] = useState<SavedProject | null>(null);
  const [renameTitle, setRenameTitle] = useState("");
  const [renameError, setRenameError] = useState("");
  const [renameBusy, setRenameBusy] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [profileNotice, setProfileNotice] = useState("");
  const [profileBusy, setProfileBusy] = useState(false);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [projects, setProjects] = useState<SavedProject[]>([]);
  const [reports, setReports] = useState<SavedReport[]>([]);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [pendingSave, setPendingSave] = useState(false);
  const [pendingReport, setPendingReport] = useState(false);
  const [waitlistConsent, setWaitlistConsent] = useState(false);
  const [waitlistBusy, setWaitlistBusy] = useState(false);
  const [reportBusy, setReportBusy] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const userEmail = authUser?.email ?? null;
  const [detailProject, setDetailProject] = useState<SavedProject | null>(null);
  const [reportPrice, setReportPrice] = useState("");
  const [reportComment, setReportComment] = useState("");
  const [stepError, setStepError] = useState("");
  const [prazoPopupOpen, setPrazoPopupOpen] = useState(false);
  const prazoInfoTriggerRef = useRef<HTMLButtonElement | null>(null);
  const prazoPopupCloseRef = useRef<HTMLButtonElement | null>(null);
  const wizardShellRef = useRef<HTMLDivElement | null>(null);

  // Sessão real (Supabase Auth). Sem configuração, a calculadora segue livre
  // e as áreas de conta mostram o aviso honesto.
  useEffect(() => {
    if (!supabase) return;
    let cancelled = false;
    supabase.auth.getSession().then(({ data }) => {
      if (cancelled) return;
      setAuthUser(toAuthUser(data.session?.user));
    });
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      setAuthUser(toAuthUser(session?.user));
      if (event === "PASSWORD_RECOVERY") {
        setAuthMode("nova-senha");
        setProfileError("");
        setProfileNotice("");
        setProfileOpen(true);
      }
    });
    return () => {
      cancelled = true;
      listener.subscription.unsubscribe();
    };
  }, []);

  // Dashboard: projetos e relatos do servidor + migração única do que estava
  // salvo neste dispositivo (fase do perfil local), sem duplicar depois.
  useEffect(() => {
    if (!authUser || !supabase) {
      setProjects([]);
      setReports([]);
      return;
    }
    let cancelled = false;
    setDashboardLoading(true);
    (async () => {
      try {
        const marker = window.localStorage.getItem("flui-migrated-user");
        const stored = window.localStorage.getItem("flui-projects");
        if (stored && marker !== authUser.id) {
          try {
            const parsed: unknown = JSON.parse(stored);
            const locais = Array.isArray(parsed) ? parsed.filter(isSavedProject) : [];
            if (locais.length > 0) {
              await migrarProjetosLocais(authUser.id, locais);
              toast.success("Seus projetos deste dispositivo foram migrados para a sua conta.");
            }
            window.localStorage.setItem("flui-migrated-user", authUser.id);
            window.localStorage.removeItem("flui-projects");
            window.localStorage.removeItem("flui-user-email");
          } catch {
            // Se a migração falhar, mantém o local para tentar na próxima entrada.
          }
        }
        const [projetos, relatos] = await Promise.all([listarProjetos(), listarRelatos()]);
        if (!cancelled) {
          setProjects(projetos);
          setReports(relatos);
        }
      } catch {
        if (!cancelled) toast.error("Não foi possível carregar seus projetos agora.");
      } finally {
        if (!cancelled) setDashboardLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [authUser]);

  // Contagem pública da waitlist (só o número, via função no banco).
  useEffect(() => {
    if (!supabase) return;
    let cancelled = false;
    supabase
      .rpc("waitlist_count")
      .then(({ data, error }) => {
        if (cancelled) return;
        // Falha de leitura mostra "—", nunca um "00" falso.
        setWaitlistCount(!error && typeof data === "number" ? data : null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Dados do perfil para a página /conta (nome e papel do cadastro).
  useEffect(() => {
    if (!authUser || !supabase) {
      setProfile(null);
      return;
    }
    let cancelled = false;
    buscarProfile(authUser.id)
      .then((dados) => {
        if (!cancelled) setProfile(dados);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [authUser]);

  // Unificação lista × conta: no login confirmado, vincula registro com o
  // mesmo e-mail ou conclui o opt-in aceito no cadastro. Sem migração
  // aplicada, o estado fica indisponível — sem fingir que está fora/dentro.
  useEffect(() => {
    if (!authUser || !supabase) {
      setMinhaWaitlist(null);
      setMinhaWaitlistStatus("pronto");
      return;
    }
    let cancelled = false;
    setMinhaWaitlistStatus("carregando");
    if (authUser.papel === "contratante" || authUser.papel === "prestador") {
      setWaitlistRole(authUser.papel);
    }
    sincronizarMinhaWaitlist()
      .then((estado) => {
        if (cancelled) return;
        setMinhaWaitlist(estado);
        setMinhaWaitlistStatus("pronto");
        if (estado) setWaitlistRole(estado.papel);
      })
      .catch(() => {
        if (!cancelled) setMinhaWaitlistStatus("indisponivel");
      });
    return () => {
      cancelled = true;
    };
  }, [authUser]);

  // Âncoras antigas da landing única (/#projetos etc.) caem nas páginas
  // novas; âncoras vivas (#calculadora, #waitlist) rolam até a seção.
  useEffect(() => {
    if (pagina !== "inicio" && pagina !== "calcular") return;
    const hash = window.location.hash;
    if (!hash) return;
    const rotaAntiga = rotaAncoraAntiga(hash);
    if (rotaAntiga) {
      navigate(rotaAntiga);
      return;
    }
    const id = hash.replace(/^#/, "");
    window.setTimeout(
      () => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }),
      60,
    );
    // Só na chegada à página.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pagina]);

  // Rascunho automático neste aparelho: cada resposta/etapa/resultado é
  // guardado por até 7 dias. Visualizar um projeto salvo não sobrescreve o
  // rascunho anterior; ajustar as respostas dele transforma o ajuste em
  // rascunho atual. Nenhum dado de conta ou segredo entra aqui.
  useEffect(() => {
    if (pagina !== "inicio" && pagina !== "calcular") return;
    if (origemProjetoSalvo) return;
    try {
      if (!rascunhoTemProgresso(answers, step, initialAnswers) && !result) {
        window.localStorage.removeItem(CHAVE_RASCUNHO_WIZARD);
        return;
      }
      window.localStorage.setItem(
        CHAVE_RASCUNHO_WIZARD,
        serializarRascunhoWizard({ step, answers, lastInput, result }),
      );
    } catch {
      // Sem armazenamento local, o wizard continua funcionando nesta tela.
    }
  }, [answers, lastInput, origemProjetoSalvo, pagina, result, step]);

  const totalSteps = answers.categoria === "videos-curtos" ? 6 : 7;

  // Chegada com rascunho/resultado restaurado: a tela nasce no topo do
  // wizard, não onde a restauração automática do navegador decidir. No
  // iPhone, recarregar no meio do wizard deixava a pessoa na lista de
  // espera. O alinhamento é instantâneo (sem herdar a rolagem suave
  // global) e ganha uma única conferência depois que fontes/load assentam
  // o layout — cancelada se a pessoa tocar/rolar antes, para nunca lutar
  // com quem já está usando a página.
  const alinharNaChegadaRef = useRef(
    deveAlinharWizardNaChegada({
      pagina,
      hash: typeof window === "undefined" ? "" : window.location.hash,
      step: estadoInicial.step,
      temProgresso:
        estadoInicial.rascunhoRestaurado &&
        rascunhoTemProgresso(
          estadoInicial.answers,
          estadoInicial.step,
          initialAnswers,
        ),
      origemProjetoSalvo: estadoInicial.origemProjetoSalvo,
    }),
  );
  useLayoutEffect(() => {
    if (!alinharNaChegadaRef.current) return;
    try {
      window.history.scrollRestoration = "manual";
    } catch {
      // Navegador sem scrollRestoration: o alinhamento abaixo ainda vale.
    }
    if (wizardShellRef.current) alinharElementoAoTopo(wizardShellRef.current);
    // Só na chegada.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!alinharNaChegadaRef.current) return;
    let cancelado = false;
    const alinhar = () => {
      if (cancelado || !wizardShellRef.current) return;
      alinharElementoAoTopo(wizardShellRef.current);
    };
    const cancelar = () => {
      cancelado = true;
    };
    const aoMostrarPagina = (event: PageTransitionEvent) => {
      // Volta pelo histórico (bfcache) mantém a posição de quem voltou.
      if (!event.persisted) alinhar();
    };
    const quadro = window.requestAnimationFrame(alinhar);
    window.addEventListener("load", alinhar);
    window.addEventListener("pageshow", aoMostrarPagina);
    document.fonts?.ready.then(alinhar).catch(() => undefined);
    const interacoes = ["pointerdown", "touchstart", "wheel", "keydown"] as const;
    interacoes.forEach((tipo) =>
      window.addEventListener(tipo, cancelar, { passive: true }),
    );
    const fim = window.setTimeout(cancelar, 3000);
    return () => {
      cancelado = true;
      window.cancelAnimationFrame(quadro);
      window.clearTimeout(fim);
      window.removeEventListener("load", alinhar);
      window.removeEventListener("pageshow", aoMostrarPagina);
      interacoes.forEach((tipo) => window.removeEventListener(tipo, cancelar));
    };
    // Só na chegada.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Enquanto houver rascunho, recarregar também não deve restaurar a
  // posição antiga: quem manda é o alinhamento da chegada acima.
  useEffect(() => {
    if (pagina !== "inicio" && pagina !== "calcular") return;
    if (!rascunhoTemProgresso(answers, step, initialAnswers) && !result) return;
    const preparar = () => {
      try {
        window.history.scrollRestoration = "manual";
      } catch {
        // Sem suporte, segue o padrão do navegador.
      }
    };
    preparar();
    window.addEventListener("beforeunload", preparar);
    return () => window.removeEventListener("beforeunload", preparar);
  }, [answers, pagina, result, step]);

  // No celular cada etapa é mais alta que a tela: a pessoa desce até as
  // opções/Continuar e, sem isto, a etapa seguinte nascia na mesma posição
  // profunda, com topo e progresso fora da tela. Ao trocar de etapa,
  // voltamos uma única vez, sem animação, ao topo do wizard; selecionar
  // opções não rola. A primeira renderização é da chegada (acima).
  const etapaAnteriorRef = useRef(step);
  useEffect(() => {
    const anterior = etapaAnteriorRef.current;
    etapaAnteriorRef.current = step;
    if (anterior === step) return;
    if ((step < 1 || step > totalSteps) && step !== 9) return;
    if (wizardShellRef.current) alinharElementoAoTopo(wizardShellRef.current);
  }, [step, totalSteps]);

  // Popup do prazo sugerido: Esc fecha; foco entra no fechar e volta ao
  // botão de informação ao fechar.
  useEffect(() => {
    if (!prazoPopupOpen) return;
    prazoPopupCloseRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPrazoPopupOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      prazoInfoTriggerRef.current?.focus();
    };
  }, [prazoPopupOpen]);
  const progress = useMemo(() => {
    if (step === 0) return 0;
    if (step >= 8) return 100;
    // A linha liga os centros das bolas: na etapa 1 ela ainda não avançou,
    // e só chega ao fim na última etapa. Sem isso, o azul invade a próxima bola.
    return ((step - 1) / (totalSteps - 1)) * 100;
  }, [step, totalSteps]);

  const scrollTo = (id: string) => {
    setMenuOpen(false);
    window.setTimeout(
      () => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }),
      20,
    );
  };

  // Menu preservado, destinos novos: rota troca de página, âncora rola
  // até a seção (landing/calculadora do visitante).
  const navegarMenu = (item: ItemMenu) => {
    setMenuOpen(false);
    if (item.destino.tipo === "ancora") {
      scrollTo(item.destino.id);
      return;
    }
    navigate(item.destino.href);
    if (!item.destino.href.includes("#")) window.scrollTo({ top: 0 });
  };

  const irParaCalculadora = () => {
    // Logado calcula em /calcular; visitante usa a calculadora da landing.
    if (authUser && pagina !== "calcular") {
      navigate("/calcular");
      window.scrollTo({ top: 0 });
      return;
    }
    if (!authUser && pagina !== "inicio" && pagina !== "calcular") {
      navigate("/#calculadora");
      return;
    }
    scrollTo("calculadora");
  };

  const limparRascunhoLocal = () => {
    try {
      window.localStorage.removeItem(CHAVE_RASCUNHO_WIZARD);
      window.sessionStorage.removeItem(CHAVE_RESULTADO_ABERTO);
    } catch {
      // Nada a limpar se o navegador bloquear armazenamento.
    }
    setOrigemProjetoSalvo(false);
    setRascunhoRestaurado(false);
  };

  const beginCalculator = () => {
    // CTA da home continua de onde a pessoa parou; começar do zero é o
    // botão explícito "Começar de novo", nunca um efeito colateral.
    if (!rascunhoTemProgresso(answers, step, initialAnswers) && !result) {
      setStep(0);
    }
    irParaCalculadora();
  };

  const resetCalculator = () => {
    limparRascunhoLocal();
    if (pagina === "projetos" || pagina === "relatos" || pagina === "conta") {
      navigate("/calcular");
      window.scrollTo({ top: 0 });
      return;
    }
    setAnswers(initialAnswers);
    setResult(null);
    setLastInput(null);
    setStep(0);
    setStepError("");
    setReportOpen(false);
    setReportSent(false);
    setReportPrice("");
    setReportComment("");
    window.setTimeout(
      () => document.getElementById("calculadora")?.scrollIntoView({ behavior: "smooth", block: "start" }),
      20,
    );
  };

  const registrarAlteracaoResposta = () => {
    if (origemProjetoSalvo) {
      try {
        window.sessionStorage.removeItem(CHAVE_RESULTADO_ABERTO);
      } catch {
        // O ajuste vira rascunho local de qualquer forma.
      }
      setOrigemProjetoSalvo(false);
    }
    setResult(null);
    setLastInput(null);
    setStepError("");
  };

  const choose = <K extends keyof WizardAnswers>(key: K, value: WizardAnswers[K]) => {
    setAnswers((current) => ({ ...current, [key]: value }));
    registrarAlteracaoResposta();
  };

  const chooseCategoria = (categoria: Categoria) => {
    setAnswers((current) => ({ ...current, categoria }));
    registrarAlteracaoResposta();
  };

  const toggleExtraCurto = (extra: ExtraCurto) => {
    setAnswers((current) => ({
      ...current,
      extrasCurtos: current.extrasCurtos.includes(extra)
        ? current.extrasCurtos.filter((item) => item !== extra)
        : [...current.extrasCurtos, extra],
    }));
    registrarAlteracaoResposta();
  };

  const toggleExtra = (extra: Extra) => {
    setAnswers((current) => ({
      ...current,
      extras: current.extras.includes(extra)
        ? current.extras.filter((item) => item !== extra)
        : [...current.extras, extra],
    }));
    registrarAlteracaoResposta();
  };

  const validateStep = (): string => {
    if (answers.categoria === "videos-curtos") {
      switch (step) {
        case 1:
          if (!answers.origem)
            return "Conte de onde vem o material para continuar.";
          if (
            !answers.quantidadeVideos ||
            answers.quantidadeVideos < 1 ||
            answers.quantidadeVideos > 60
          )
            return "Informe uma quantidade entre 1 e 60 vídeos.";
          if (
            !answers.duracaoSegundos ||
            answers.duracaoSegundos < 5 ||
            answers.duracaoSegundos > 180
          )
            return "Informe uma duração média entre 5 e 180 segundos.";
          return "";
        case 2:
          if (!answers.material)
            return "Conte como está o material para continuar.";
          if (!answers.gancho)
            return "Informe como fica a ideia e o gancho para continuar.";
          if ((answers.quantidadeVideos ?? 1) > 1 && !answers.repeticao)
            return "Informe se os vídeos seguem série ou template.";
          return "";
        case 3:
          if (!answers.legenda)
            return "Informe o tipo de legenda para continuar.";
          if (!answers.motion)
            return "Informe o nível de motion para continuar.";
          if (
            (answers.motion !== "nenhum" || answers.legenda === "animada") &&
            !answers.identidadeVisual
          )
            return "Informe se a identidade visual já existe para continuar.";
          if (!answers.broll)
            return "Informe como fica o b-roll para continuar.";
          return "";
        case 4:
          if (!answers.audio)
            return "Informe o tratamento de áudio para continuar.";
          if (!answers.cor)
            return "Informe o tratamento de cor para continuar.";
          if (!answers.revisoes)
            return "Informe quantas rodadas de revisão estão inclusas.";
          return "";
        case 5:
          if (!answers.cliente)
            return "Informe para quem são os vídeos para continuar.";
          if ((answers.quantidadeVideos ?? 1) > 1 && !answers.cadenciaEntrega)
            return "Informe como o lote será entregue para continuar.";
          if (answers.prazoDias === undefined)
            return "Escolha um prazo ou marque “Não sei / sem prazo definido” para continuar.";
          if (answers.prazoDias !== null && answers.prazoDias < 1)
            return "Informe um prazo de pelo menos 1 dia ou marque “Não sei / sem prazo definido”.";
          return "";
        case 6:
          // Trava final: mesmo vindo de um estado antigo/reaberto, o resultado
          // só sai depois da escolha consciente de prazo.
          if (answers.prazoDias === undefined)
            return "Volte uma etapa e escolha um prazo ou marque “Não sei / sem prazo definido” para ver a estimativa.";
          if (answers.prazoDias !== null && answers.prazoDias < 1)
            return "Volte uma etapa e informe um prazo de pelo menos 1 dia ou marque “Não sei / sem prazo definido”.";
          return "";
        default:
          return "";
      }
    }

    switch (step) {
      case 1:
        if (
          !answers.duracaoMinutos ||
          answers.duracaoMinutos < 1 ||
          answers.duracaoMinutos > 240
        )
          return "Informe uma duração entre 1 e 240 minutos.";
        return "";
      case 2:
        if (!answers.material)
          return "Conte como está o material bruto para continuar.";
        if (!answers.volumeBruto)
          return "Informe quanto material bruto existe (pode ser “não sei”).";
        return "";
      case 3:
        if (!answers.roteiro)
          return "Informe se o vídeo tem roteiro para continuar.";
        if (!answers.broll) return "Informe como fica o b-roll para continuar.";
        return "";
      case 4:
        if (!answers.motion)
          return "Informe o nível de motion graphics para continuar.";
        if (answers.motion !== "nenhum" && !answers.identidadeVisual)
          return "Informe se a identidade visual já existe para continuar.";
        if (!answers.cor) return "Informe o tratamento de cor para continuar.";
        return "";
      case 5:
        if (!answers.audio)
          return "Informe o tratamento de áudio para continuar.";
        if (!answers.revisoes)
          return "Informe quantas rodadas de revisão estão inclusas.";
        return "";
      case 6:
        if (!answers.cliente)
          return "Informe para quem é o vídeo para continuar.";
        return "";
      case 7:
        if (answers.prazoDias === undefined)
          return "Escolha um prazo ou marque “Não sei / sem prazo definido” para ver a estimativa.";
        if (answers.prazoDias !== null && answers.prazoDias < 1)
          return "Informe um prazo de pelo menos 1 dia ou marque “Não sei / sem prazo definido”.";
        return "";
      default:
        return "";
    }
  };

  const buildInput = (
    prazoDias: number | null,
    clienteFallback?: EstimativaInput["cliente"]
  ): EstimativaInput | null => {
    if (answers.categoria === "videos-curtos") {
      const {
        origem,
        quantidadeVideos,
        duracaoSegundos,
        material,
        gancho,
        legenda,
        broll,
        motion,
        cor,
        audio,
        revisoes,
      } = answers;
      const cliente = answers.cliente ?? clienteFallback;
      if (
        !origem ||
        !quantidadeVideos ||
        !duracaoSegundos ||
        !material ||
        !gancho ||
        !legenda ||
        !broll ||
        !motion ||
        !cor ||
        !audio ||
        !revisoes ||
        !cliente
      )
        return null;
      return {
        categoria: "videos-curtos",
        origem,
        quantidadeVideos,
        duracaoSegundos,
        material,
        gancho,
        repeticao:
          quantidadeVideos === 1 ? "unico" : (answers.repeticao ?? "unico"),
        legenda,
        broll,
        motion,
        identidadeVisual: answers.identidadeVisual,
        audio,
        cor,
        revisoes,
        cliente,
        cadenciaEntrega: answers.cadenciaEntrega ?? "tudo-junto",
        prazoDias,
        extras: answers.extrasCurtos,
      };
    }

    const {
      duracaoMinutos,
      material,
      volumeBruto,
      roteiro,
      broll,
      motion,
      cor,
      audio,
      revisoes,
    } = answers;
    const cliente = answers.cliente ?? clienteFallback;
    if (
      !duracaoMinutos ||
      !material ||
      !volumeBruto ||
      !roteiro ||
      !broll ||
      !motion ||
      !cor ||
      !audio ||
      !revisoes ||
      !cliente
    )
      return null;
    return {
      categoria: "youtube-longform",
      duracaoMinutos,
      material,
      volumeBruto,
      roteiro,
      broll,
      motion,
      identidadeVisual: answers.identidadeVisual,
      audio,
      cor,
      revisoes,
      cliente,
      prazoDias,
      extras: answers.extras,
    };
  };

  // Sugestão provisória para a etapa de prazo. Nos curtos ela aparece antes
  // dos extras; se um extra mudar o esforço, o resultado recalcula a sugestão.
  const inputPrazoSugerido = buildInput(null, "criador-comecando");
  const prazoSugeridoAtual = inputPrazoSugerido
    ? estimarPreco(inputPrazoSugerido).prazoSugerido
    : undefined;
  const prazoSugeridoDetalhe = detailProject
    ? (detailProject.result.prazoSugerido ??
      estimarPreco(detailProject.answers).prazoSugerido)
    : undefined;

  const finishCalculation = (prazoDias: number | null) => {
    const input = buildInput(prazoDias);
    if (!input) {
      setStepError("Faltou responder alguma etapa. Volte e complete o escopo.");
      return;
    }
    setLastInput(input);
    setReportSent(false);
    setReportOpen(false);
    setStep(8);
    window.setTimeout(() => {
      setResult(estimarPreco(input));
      setStep(9);
      window.setTimeout(
        () =>
          document
            .getElementById("resultado")
            ?.scrollIntoView({ behavior: "smooth", block: "start" }),
        80
      );
    }, 1000);
  };

  const nextStep = () => {
    const error = validateStep();
    if (error) {
      setStepError(error);
      return;
    }
    setStepError("");
    if (step === totalSteps) {
      // validateStep garante escolha explícita nas duas categorias: número de
      // dias ou null (não sei/sem prazo; FLUI sugere). Prazo nunca é pulado em silêncio.
      finishCalculation(answers.prazoDias ?? null);
      return;
    }
    setStep(current => current + 1);
  };

  const previousStep = () => {
    setStepError("");
    if (step > 1 && step <= totalSteps) setStep(current => current - 1);
    else if (step === 1) setStep(0);
  };

  const guardarAcaoPendente = (acao: AcaoPendente) => {
    try {
      window.sessionStorage.setItem(CHAVE_ACAO_PENDENTE, serializarAcaoPendente(acao));
    } catch {
      // Sem armazenamento da sessão, a ação ainda vale nesta tela.
    }
  };

  const limparAcaoPendente = () => {
    try {
      window.sessionStorage.removeItem(CHAVE_ACAO_PENDENTE);
    } catch {
      // Nada a limpar.
    }
  };

  const saveProject = async (title: string): Promise<boolean> => {
    if (!result || !lastInput || !authUser) return false;
    try {
      const saved = await salvarProjeto(authUser.id, title, lastInput, result);
      setProjects((current) => [saved, ...current]);
      setPendingSave(false);
      toast.success(`“${saved.title}” salvo na sua conta. Você o encontra em Meus projetos.`);
      return true;
    } catch {
      toast.error("Não foi possível salvar agora. Tente novamente em instantes.");
      return false;
    }
  };

  // Nome sugerido pelo escopo, único entre os projetos da pessoa: ela edita
  // antes de salvar e, se apagar tudo, a sugestão volta como fallback.
  const tituloSugeridoAtual = () =>
    lastInput
      ? sugestaoTituloProjeto(lastInput, projects.map((project) => project.title))
      : "Meu projeto";

  const confirmarSalvar = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaveBusy(true);
    const ok = await saveProject(normalizarTituloProjeto(profileTitle, tituloSugeridoAtual()));
    setSaveBusy(false);
    if (ok) setSaveOpen(false);
  };

  const abrirRenomear = (project: SavedProject) => {
    setRenameProject(project);
    setRenameTitle(project.title);
    setRenameError("");
  };

  const confirmarRenomear = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!renameProject) return;
    const erro = validarTituloProjeto(renameTitle);
    if (erro) {
      setRenameError(erro);
      return;
    }
    setRenameBusy(true);
    try {
      const updated = await renomearProjeto(renameProject.id, renameTitle);
      setProjects((current) =>
        current.map((project) => (project.id === updated.id ? updated : project)),
      );
      setDetailProject((current) => (current?.id === updated.id ? updated : current));
      setRenameProject(null);
      toast.success(`Projeto renomeado para “${updated.title}”.`);
    } catch {
      setRenameError("Não foi possível renomear agora. Tente novamente em instantes.");
    } finally {
      setRenameBusy(false);
    }
  };

  // Conclui o salvar/relatar que ficou pendente durante o login/cadastro,
  // para a estimativa não se perder — e só então cai em /conta.
  const concluirAcaoPendente = async (userId: string) => {
    let acao: AcaoPendente | null = null;
    try {
      acao = lerAcaoPendente(window.sessionStorage.getItem(CHAVE_ACAO_PENDENTE));
    } catch {
      acao = null;
    }
    if (!acao && pendingSave && result && lastInput) {
      acao = { tipo: "salvar", titulo: normalizarTituloProjeto(profileTitle, tituloSugeridoAtual()), answers: lastInput, result, criadoEm: Date.now() };
    }
    if (!acao && pendingReport && result && lastInput) {
      acao = {
        tipo: "relatar",
        precoReal: Number(reportPrice),
        comentario: reportComment,
        answers: lastInput,
        result,
        criadoEm: Date.now(),
      };
    }
    setPendingSave(false);
    setPendingReport(false);
    if (!acao) return;
    try {
      if (acao.tipo === "salvar") {
        const saved = await salvarProjeto(userId, normalizarTituloProjeto(acao.titulo, sugestaoTituloProjeto(acao.answers, projects.map((project) => project.title))), acao.answers, acao.result);
        setProjects((current) => [saved, ...current]);
        toast.success("Projeto salvo na sua conta — você o encontra em Meus projetos, no menu.");
      } else {
        const saved = await enviarRelato(userId, {
          precoReal: acao.precoReal,
          comentario: acao.comentario,
          answers: acao.answers,
          result: acao.result,
        });
        setReports((current) => [saved, ...current]);
        setReportSent(true);
        toast.success("Relato enviado. Só você e a FLUI veem — obrigado por calibrar o motor.");
      }
      limparAcaoPendente();
    } catch {
      // Mantém a intenção guardada: na próxima entrada, tentamos de novo.
      toast.error("Você entrou, mas não foi possível concluir o salvamento agora. Tente de novo em instantes.");
    }
  };

  // Entrar ou criar conta (com sessão) cai sempre em /conta.
  const entrarNaConta = async (userId: string, mensagem: string) => {
    setProfileOpen(false);
    toast.success(mensagem);
    await concluirAcaoPendente(userId);
    navigate(destinoPosLogin());
    window.scrollTo({ top: 0 });
  };

  const openSave = () => {
    if (!result || !lastInput) return;
    if (!supabaseConfigurado) {
      toast(AVISO_SEM_SUPABASE);
      return;
    }
    const sugestao = tituloSugeridoAtual();
    setProfileTitle(sugestao);
    if (authUser) setSaveOpen(true);
    else {
      if (lastInput) {
        guardarAcaoPendente({
          tipo: "salvar",
          titulo: sugestao,
          answers: lastInput,
          result,
          criadoEm: Date.now(),
        });
      }
      setPendingSave(true);
      setAuthMode("cadastrar");
      setProfileError("");
      setProfileNotice("");
      setProfileOpen(true);
    }
  };

  const openProfile = (mode: "entrar" | "cadastrar" = "entrar") => {
    setPendingSave(false);
    setPendingReport(false);
    setAuthMode(mode);
    setProfileError("");
    setProfileNotice("");
    setProfileConsent(false);
    setProfileWaitlistConsent(false);
    setProfileOpen(true);
    setMenuOpen(false);
  };

  // Lista → conta: mesmo e-mail e papel preenchidos; consentimentos nascem
  // desmarcados porque conta é outro aceite.
  const openProfileFromWaitlist = (mode: "entrar" | "cadastrar") => {
    setPendingSave(false);
    setPendingReport(false);
    setAuthMode(mode);
    setProfileEmail(waitlistEmail.trim().toLowerCase());
    setProfileRole(waitlistRole);
    setProfileConsent(false);
    setProfileWaitlistConsent(false);
    setProfileError("");
    setProfileNotice("");
    setProfileOpen(true);
    setMenuOpen(false);
  };

  const handleAuthSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase) {
      setProfileError(AVISO_SEM_SUPABASE);
      return;
    }
    setProfileError("");
    setProfileNotice("");
    setProfileBusy(true);
    try {
      if (authMode === "recuperar") {
        if (!isValidEmail(profileEmail)) {
          setProfileError("Digite um e-mail válido para continuar.");
          return;
        }
        const { error } = await supabase.auth.resetPasswordForEmail(
          profileEmail.trim().toLowerCase(),
          { redirectTo: window.location.origin },
        );
        if (error) throw error;
        setProfileNotice(
          "Se esse e-mail tiver conta, enviamos um link para você criar uma nova senha.",
        );
        return;
      }
      if (authMode === "nova-senha") {
        if (profilePassword.length < 6) {
          setProfileError("A senha precisa ter pelo menos 6 caracteres.");
          return;
        }
        const { error } = await supabase.auth.updateUser({ password: profilePassword });
        if (error) throw error;
        setProfilePassword("");
        const { data: sessao } = await supabase.auth.getSession();
        if (sessao.session?.user) {
          await entrarNaConta(sessao.session.user.id, "Senha atualizada. Você já está na sua conta.");
        } else {
          setProfileOpen(false);
          toast.success("Senha atualizada. Você já está na sua conta.");
        }
        return;
      }
      if (authMode === "cadastrar") {
        const erro = validarCadastro({
          email: profileEmail,
          senha: profilePassword,
          consentimento: profileConsent,
        });
        if (erro) {
          setProfileError(erro);
          return;
        }
        const consentimentoEm = new Date().toISOString();
        if (pendingSave && result && lastInput) {
          guardarAcaoPendente({
            tipo: "salvar",
            titulo: normalizarTituloProjeto(profileTitle, tituloSugeridoAtual()),
            answers: lastInput,
            result,
            criadoEm: Date.now(),
          });
        }
        const { data, error } = await supabase.auth.signUp({
          email: profileEmail.trim().toLowerCase(),
          password: profilePassword,
          options: {
            emailRedirectTo: window.location.origin,
            data: {
              nome: profileName.trim(),
              papel: profileRole,
              consentimento_em: consentimentoEm,
              ...metadadosWaitlistCadastro({
                aceitou: profileWaitlistConsent,
                papel: profileRole,
                consentimentoEm,
              }),
            },
          },
        });
        if (error) throw error;
        setProfilePassword("");
        if (data.session && data.user) {
          await garantirProfile(data.user.id, {
            nome: profileName,
            papel: profileRole,
            consentimentoEm,
          }).catch(() => undefined);
          let mensagemConta = "Conta criada. Bem-vindo à FLUI.";
          if (profileWaitlistConsent) {
            try {
              const estado = await sincronizarMinhaWaitlist();
              if (estado) {
                setMinhaWaitlist(estado);
                setMinhaWaitlistStatus("pronto");
                if (estado.resultado === "criado")
                  setWaitlistCount((current) => (current === null ? current : current + 1));
                mensagemConta = "Conta criada. Bem-vindo à FLUI. Você também entrou na lista de espera.";
              } else {
                mensagemConta = "Conta criada. Não conseguimos concluir sua entrada na lista agora; você pode tentar de novo na sua conta, sem criar outro cadastro.";
              }
            } catch {
              mensagemConta = "Conta criada. Não conseguimos concluir sua entrada na lista agora; você pode tentar de novo na sua conta, sem criar outro cadastro.";
            }
          }
          await entrarNaConta(data.user.id, mensagemConta);
        } else {
          setProfileNotice(
            pendingSave || pendingReport
              ? "Conta criada. Enviamos um e-mail de confirmação — clique no link e depois entre aqui que a gente conclui o que ficou pendente, sem perder sua estimativa. Se não chegar em alguns minutos, olhe a caixa de spam."
              : profileWaitlistConsent
                ? "Conta criada. Enviamos um e-mail de confirmação — clique no link e depois entre aqui. Sua entrada na lista de espera fica guardada com o mesmo e-mail."
                : "Conta criada. Enviamos um e-mail de confirmação — clique no link e depois entre aqui. Se não chegar em alguns minutos, olhe a caixa de spam.",
          );
          setAuthMode("entrar");
        }
        return;
      }
      // entrar
      if (!isValidEmail(profileEmail) || !profilePassword) {
        setProfileError("Digite seu e-mail e sua senha para continuar.");
        return;
      }
      const { data, error } = await supabase.auth.signInWithPassword({
        email: profileEmail.trim().toLowerCase(),
        password: profilePassword,
      });
      if (error) throw error;
      setProfilePassword("");
      if (data.user) await entrarNaConta(data.user.id, "Você entrou na sua conta FLUI.");
    } catch (error) {
      setProfileError(mensagemErroAuth(error as { message?: string }));
    } finally {
      setProfileBusy(false);
    }
  };

  const logout = async () => {
    limparRascunhoLocal();
    setAnswers(initialAnswers);
    setResult(null);
    setLastInput(null);
    setStep(0);
    await supabase?.auth.signOut();
    setProjects([]);
    setReports([]);
    setProfile(null);
    setMinhaWaitlist(null);
    setDeleteConfirm(false);
    setMenuOpen(false);
    navigate("/");
    window.scrollTo({ top: 0 });
    toast("Você saiu da sua conta. Seus projetos continuam salvos nela.");
  };

  const handleDeleteData = async (sairDaLista = false) => {
    if (!authUser) return;
    if (!deleteConfirm) {
      setDeleteConfirm(true);
      return;
    }
    try {
      await apagarMeusDados(authUser.id, sairDaLista);
      limparRascunhoLocal();
      setAnswers(initialAnswers);
      setResult(null);
      setLastInput(null);
      setStep(0);
      setProjects([]);
      setReports([]);
      setProfile(null);
      setMinhaWaitlist(null);
      setDeleteConfirm(false);
      navigate("/");
      window.scrollTo({ top: 0 });
      toast.success(
        "Seus projetos, relatos e perfil foram apagados e a sessão foi encerrada.",
      );
    } catch {
      toast.error("Não foi possível apagar agora. Tente novamente em instantes.");
    }
  };

  const handleWaitlistSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabaseConfigurado) {
      setWaitlistError(AVISO_SEM_SUPABASE);
      return;
    }
    // Logado: um toque com o e-mail da conta, sem redigitar — mas com aceite.
    if (authUser) {
      if (!waitlistConsent) {
        setWaitlistError("Para entrar na lista, é preciso aceitar o uso do seu e-mail conforme a Política de Privacidade.");
        return;
      }
      setWaitlistError("");
      setWaitlistBusy(true);
      try {
        const estado = await entrarWaitlistLogado(waitlistRole, "logado");
        if (!estado || estado.resultado === "conflito") {
          setWaitlistError("Não conseguimos concluir sua entrada na lista agora. Confira em Minha conta ou tente de novo em instantes.");
          return;
        }
        setMinhaWaitlist(estado);
        setMinhaWaitlistStatus("pronto");
        if (estado.resultado === "criado")
          setWaitlistCount((current) => (current === null ? current : current + 1));
        toast.success("Você está na lista. Quando a próxima etapa abrir, avisaremos por e-mail.");
      } catch (error) {
        if (isErroMigracaoWaitlist(error)) {
          // Prévia antes da migração: registra pelo caminho público atual e
          // avisa que o vínculo entra quando a migração for aplicada.
          try {
            const resultado = await entrarWaitlist(authUser.email, waitlistRole);
            if (resultado === "ok")
              setWaitlistCount((current) => (current === null ? current : current + 1));
            setWaitlistOutcome(resultado === "ok" ? "novo" : "duplicado");
            setWaitlistSent(true);
          } catch {
            setWaitlistError("Não foi possível concluir o cadastro. Tente novamente em instantes.");
          }
        } else {
          setWaitlistError("Não foi possível concluir o cadastro. Tente novamente em instantes.");
        }
      } finally {
        setWaitlistBusy(false);
      }
      return;
    }
    const erro = validarWaitlist({ email: waitlistEmail, consentimento: waitlistConsent });
    if (erro) {
      setWaitlistError(erro);
      return;
    }
    setWaitlistError("");
    setWaitlistBusy(true);
    try {
      const resultado = await entrarWaitlist(waitlistEmail, waitlistRole);
      if (resultado === "ok")
        setWaitlistCount((current) => (current === null ? current : current + 1));
      setWaitlistOutcome(resultado === "ok" ? "novo" : "duplicado");
      setWaitlistConviteDispensado(false);
      setWaitlistSent(true);
    } catch {
      setWaitlistError("Não foi possível concluir o cadastro. Tente novamente em instantes.");
    } finally {
      setWaitlistBusy(false);
    }
  };

  // Gestão da lista em /conta.
  const handleEntrarListaConta = async (papel: Papel): Promise<boolean> => {
    try {
      const estado = await entrarWaitlistLogado(papel, "conta");
      if (!estado || estado.resultado === "conflito") return false;
      setMinhaWaitlist(estado);
      setMinhaWaitlistStatus("pronto");
      if (estado.resultado === "criado")
        setWaitlistCount((current) => (current === null ? current : current + 1));
      toast.success("Você entrou na lista de espera.");
      return true;
    } catch {
      return false;
    }
  };

  const handleTrocarPapelLista = async (papel: Papel): Promise<boolean> => {
    if (minhaWaitlist?.papel === papel) return true;
    try {
      const estado = await trocarPapelWaitlist(papel);
      if (!estado) return false;
      setMinhaWaitlist(estado);
      toast.success("Papel na lista atualizado.");
      return true;
    } catch {
      return false;
    }
  };

  const handleSairLista = async (): Promise<boolean> => {
    try {
      const saiu = await sairWaitlist();
      if (!saiu) return false;
      setMinhaWaitlist(null);
      setWaitlistCount((current) => (current === null ? current : Math.max(0, current - 1)));
      toast.success("Você saiu da lista de espera. Pode entrar de novo quando quiser.");
      return true;
    } catch {
      return false;
    }
  };

  const handleReportSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const preco = Number(reportPrice);
    if (!result || !lastInput || !Number.isFinite(preco) || preco <= 0) return;
    if (!supabaseConfigurado) {
      toast(AVISO_SEM_SUPABASE);
      return;
    }
    if (!authUser) {
      guardarAcaoPendente({
        tipo: "relatar",
        precoReal: preco,
        comentario: reportComment,
        answers: lastInput,
        result,
        criadoEm: Date.now(),
      });
      setPendingReport(true);
      setAuthMode("cadastrar");
      setProfileError("");
      setProfileNotice("");
      setProfileOpen(true);
      toast("Entre ou crie sua conta para enviar o relato — ele fica privado.");
      return;
    }
    setReportBusy(true);
    try {
      const saved = await enviarRelato(authUser.id, {
        precoReal: preco,
        comentario: reportComment,
        answers: lastInput,
        result,
      });
      setReports((current) => [saved, ...current]);
      setReportSent(true);
      toast.success("Relato enviado. Só você e a FLUI veem — obrigado por calibrar o motor.");
    } catch {
      toast.error("Não foi possível enviar o relato agora. Tente novamente em instantes.");
    } finally {
      setReportBusy(false);
    }
  };

  const deleteProject = async (id: string) => {
    try {
      await excluirProjeto(id);
      setProjects((current) => current.filter((project) => project.id !== id));
      setDetailProject(null);
      toast("Projeto removido da sua conta.");
    } catch {
      toast.error("Não foi possível excluir agora. Tente novamente em instantes.");
    }
  };

  const openSavedResult = (project: SavedProject) => {
    setDetailProject(null);
    try {
      window.sessionStorage.setItem(CHAVE_RESULTADO_ABERTO, JSON.stringify(project));
    } catch {
      // Sem armazenamento da sessão, a calculadora abre do começo.
    }
    navigate("/calcular");
    window.scrollTo({ top: 0 });
  };

  return (
    <main className="flui-page">
      <SiteHeaderMenu
        menuOpen={menuOpen}
        onOpenMenu={() => setMenuOpen(true)}
        onCloseMenu={() => setMenuOpen(false)}
        onBrand={() => (pagina === "inicio" ? scrollTo("top") : (navigate("/"), window.scrollTo({ top: 0 })))}
        itens={itensMenu(Boolean(authUser), pagina)}
        onNavigate={navegarMenu}
        userEmail={userEmail}
        onOpenProfile={openProfile}
        onOpenConta={() => { setMenuOpen(false); navigate("/conta"); window.scrollTo({ top: 0 }); }}
        onLogout={() => void logout()}
      />

      {pagina === "inicio" && <>
      <section id="top" className="hero-section">
        <div className="hero-copy">
          <p className="eyebrow"><span className="eyebrow-dot" />FLUI PRICE ENGINE / MVP</p>
          <h1>DESCUBRA O<br /><em>VALOR</em> DO SEU<br />PROJETO.</h1>
          <p className="hero-deck">Uma estimativa inteligente para contratar edição de vídeo com mais clareza, antes de publicar na FLUI — para YouTube longo e vídeos curtos.</p>
          <div className="hero-signals">
            <span><Sparkles size={16} strokeWidth={1.7} />Estimativa beta transparente</span>
            <span><Clock3 size={16} strokeWidth={1.7} />Resultado em tempo real</span>
          </div>
          <button className="primary-button hero-button" onClick={beginCalculator}>Calcular faixa <ArrowDownRight size={18} /></button>
        </div>
        <div className="hero-visual" aria-hidden="true">
          <img src={HERO_IMAGE} alt="" />
          <div className="hero-visual-caption"><span>01 / 06</span><span>ESTIMATIVA<br />ORIENTATIVA</span></div>
        </div>
        <div className="hero-index">01<span>/</span>06</div>
        <div className="scroll-note"><span className="scroll-line" />Role para explorar</div>
      </section>

      <section className="manifesto-section section-pad">
        <div className="section-index"><span>02</span><span>POR QUE FLUI</span></div>
        <div className="manifesto-grid">
          <div><p className="kicker">NÃO É SÓ SOBRE DURAÇÃO.</p><h2>O tamanho de um projeto aparece nos detalhes.</h2></div>
          <div className="manifesto-side"><p>Quanto custa um vídeo não depende apenas de quantos minutos ele terá. A FLUI transforma características do trabalho em uma leitura simples de esforço — sem fórmulas genéricas de hora × minuto. Nesta primeira fase, para YouTube longo e vídeos curtos.</p><button className="line-button" onClick={beginCalculator}>Entender meu projeto <ArrowRight size={17} /></button></div>
        </div>
        <div className="process-strip"><div className="process-item"><span>01</span><strong>6–7 etapas</strong><small>sobre o projeto</small></div><div className="process-connector" /><div className="process-item"><span>02</span><strong>Esforço</strong><small>horas por etapa</small></div><div className="process-connector" /><div className="process-item process-accent"><span>03</span><strong>Faixa de preço</strong><small>orientativa e clara</small></div></div>
      </section>

      </>}

      {(pagina === "inicio" || pagina === "calcular") && <>
      <section id="calculadora" className={pagina === "calcular" ? "calculator-section section-pad calculator-page" : "calculator-section section-pad"}>
        <div className="section-index"><span>{pagina === "calcular" ? "01" : "03"}</span><span>CALCULADORA</span></div>
        <div className="calculator-heading"><div><p className="kicker">UMA DECISÃO POR VEZ</p><h2>Vamos dimensionar<br />o seu projeto.</h2></div><p className="calculator-note">A resposta fica guardada enquanto você avança. Você pode voltar e ajustar qualquer etapa.</p></div>

        <div className="wizard-shell" ref={wizardShellRef}>
          <div className="wizard-rail">
            <div className="wizard-rail-top"><span>FLUI / ENGINE</span><span>{step >= 9 ? "RESULTADO" : step === 8 ? "PROCESSANDO" : step === 0 ? "INTRO" : `${step.toString().padStart(2, "0")} / ${totalSteps.toString().padStart(2, "0")}`}</span></div>
            <div className="progress-rail-body"><div className="progress-track"><div className="progress-fill" style={{ "--progress": progress / 100 } as CSSProperties} /></div><div className="progress-steps">{Array.from({ length: totalSteps }, (_, index) => index + 1).map((item) => <span key={item} className={step >= item ? "active" : ""} aria-current={step === item ? "step" : undefined}>{item.toString().padStart(2, "0")}</span>)}</div></div>
            <div className="wizard-rail-bottom"><span>ESTIMATIVA BETA</span><span>01 — {totalSteps.toString().padStart(2, "0")}</span></div>
          </div>

          <div className="wizard-content">
            {step === 0 && <div className="wizard-intro step-enter"><p className="eyebrow">COMECE POR AQUI</p><h3>NÃO SABE QUANTO<br /><em>COBRAR</em> OU PAGAR<br />POR UM VÍDEO?</h3><p>Escolha o formato e responda etapas rápidas sobre o escopo. A faixa é orientativa e baseada em horas de trabalho por etapa, não em fórmulas genéricas.</p>
              <div className="category-selector" role="group" aria-label="Tipo de vídeo">
                <button type="button" className={`category-option category-option-youtube ${answers.categoria === "youtube-longform" ? "selected" : ""}`} onClick={() => chooseCategoria("youtube-longform")} aria-pressed={answers.categoria === "youtube-longform"}>
                  <span className="category-option-media" aria-hidden="true"><img src={YOUTUBE_IMAGE} alt="" /></span>
                  <span className="category-option-copy"><span className="category-option-number">01 · 16:9</span><strong>YouTube longo</strong><small>Vídeo de canal, em minutos</small><span className="category-option-arrow" aria-hidden="true">{answers.categoria === "youtube-longform" ? <Check size={17} /> : <ArrowUpRight size={17} />}</span></span>
                </button>
                <button type="button" className={`category-option category-option-short ${answers.categoria === "videos-curtos" ? "selected" : ""}`} onClick={() => chooseCategoria("videos-curtos")} aria-pressed={answers.categoria === "videos-curtos"}>
                  <span className="category-option-media" aria-hidden="true"><img src={HERO_IMAGE} alt="" /></span>
                  <span className="category-option-copy"><span className="category-option-number">02 · 9:16</span><strong>Vídeos curtos</strong><small>Reels, Shorts e TikTok, avulso ou pacote</small><span className="category-option-arrow" aria-hidden="true">{answers.categoria === "videos-curtos" ? <Check size={17} /> : <ArrowUpRight size={17} />}</span></span>
                </button>
              </div>
              <button className="primary-button" onClick={() => setStep(1)}>Começar {answers.categoria === "videos-curtos" ? "vídeos curtos" : "YouTube longo"} <ArrowRight size={18} /></button><div className="intro-footnote"><Zap size={15} /> {authUser ? "Você está na sua conta: salve o projeto ao final." : "Sem login. Leva menos de 2 minutos."}</div><button className="help-link" onClick={() => setHowItWorksOpen(true)}><CircleHelp size={16} />Como a estimativa funciona</button>{rascunhoTemProgresso(answers, step, initialAnswers) && <div className="draft-actions"><span className="draft-note">{rascunhoRestaurado ? "Rascunho restaurado neste aparelho" : "Respostas salvas neste aparelho por até 7 dias"}</span><button type="button" className="draft-reset-button" onClick={resetCalculator}><RefreshCw size={15} />Começar de novo</button></div>}</div>}

            {step >= 1 && step <= totalSteps && <div className="wizard-question step-enter" key={`${answers.categoria}-${step}`}>
              <div className="question-top"><p className="eyebrow">{categoriaLabels[answers.categoria].toUpperCase()} · ETAPA {step} / {totalSteps.toString().padStart(2, "0")}</p><div className="draft-actions"><button type="button" className="draft-reset-button" onClick={resetCalculator}><RefreshCw size={15} />Começar de novo</button><button className="back-link" onClick={previousStep}><ArrowLeft size={15} />Voltar</button></div></div>

              {answers.categoria === "youtube-longform" && step === 1 && <><h3>QUANTO TEMPO VAI DURAR<br />O VÍDEO PRONTO?</h3><p className="question-help">Considere o vídeo final publicado no YouTube, não a quantidade de material bruto.</p><div className="duration-chips">{[{ label: "Vídeo enxuto", sub: "até 5 min", value: 5 }, { label: "Vídeo padrão", sub: "5–10 min", value: 8 }, { label: "Vídeo de canal", sub: "10–15 min", value: 12 }, { label: "Vídeo longo", sub: "15–25 min", value: 20 }, { label: "Vídeo extenso", sub: "25 min+", value: 30 }].map((item) => <button key={item.value} className={answers.duracaoMinutos === item.value ? "duration-chip selected" : "duration-chip"} onClick={() => choose("duracaoMinutos", toggleChoice(answers.duracaoMinutos, item.value))} aria-pressed={answers.duracaoMinutos === item.value}><strong>{item.label}</strong><small>{item.sub}</small><span>{item.value}<i>min</i></span></button>)}</div><label className="exact-duration"><span>Ou digite a duração exata:</span><div><input type="number" min="1" max="240" value={answers.duracaoMinutos ?? ""} onChange={(event) => choose("duracaoMinutos", event.target.value ? Number(event.target.value) : undefined)} aria-label="Duração exata em minutos" /><span>minutos</span></div></label></>}

              {answers.categoria === "youtube-longform" && step === 2 && <><h3>COMO ESTÁ<br />O MATERIAL?</h3><p className="question-help">O ponto de partida muda o esforço de organização e seleção.</p>
                <ChoiceGroup subtitle="Estado do material bruto" selected={answers.material} onSelect={(value) => choose("material", value)} options={[
                  { value: "organizado", label: materialLabels.organizado, detail: "Já selecionado, com nomes e pastas claras." },
                  { value: "parcial", label: materialLabels.parcial, detail: "Existe, mas precisa de algum trabalho de triagem." },
                  { value: "desorganizado", label: materialLabels.desorganizado, detail: "Muito material bruto, sem seleção prévia." },
                ]} />
                <ChoiceGroup subtitle="Quanto material bruto existe para cada minuto final?" selected={answers.volumeBruto} onSelect={(value) => choose("volumeBruto", value)} options={[
                  { value: "ate-3x", label: volumeLabels["ate-3x"], detail: "Gravação enxuta, perto do que vai ao ar." },
                  { value: "3x-8x", label: volumeLabels["3x-8x"], detail: "Volume típico de um vídeo de canal." },
                  { value: "mais-8x", label: volumeLabels["mais-8x"], detail: "Muita coisa gravada para decupar." },
                  { value: "nao-sei", label: volumeLabels["nao-sei"], detail: "Sem problema: a estimativa indica confiança menor." },
                ]} /></>}

              {answers.categoria === "youtube-longform" && step === 3 && <><h3>ROTEIRO<br />E B-ROLL</h3><p className="question-help">Quem constrói a narrativa e quem busca as imagens de apoio.</p>
                <ChoiceGroup subtitle="O vídeo tem roteiro?" selected={answers.roteiro} onSelect={(value) => choose("roteiro", value)} options={[
                  { value: "fechado", label: roteiroLabels.fechado, detail: "Texto e estrutura definidos antes da edição." },
                  { value: "topicos", label: roteiroLabels.topicos, detail: "Estrutura em tópicos; o editor monta a ordem." },
                  { value: "sem-roteiro", label: roteiroLabels["sem-roteiro"], detail: "A história é construída na edição." },
                ]} />
                <ChoiceGroup subtitle="E o b-roll (imagens de apoio)?" selected={answers.broll} onSelect={(value) => choose("broll", value)} options={[
                  { value: "nenhum", label: brollLabels.nenhum, detail: "Só o material principal na tela." },
                  { value: "fornecido", label: brollLabels.fornecido, detail: "Você entrega as imagens; o editor insere." },
                  { value: "editor-busca", label: brollLabels["editor-busca"], detail: "O editor pesquisa e seleciona as imagens." },
                ]} /></>}

              {answers.categoria === "youtube-longform" && step === 4 && <><h3>MOTION<br />E COR</h3><p className="question-help">Elementos animados e o acabamento visual do vídeo.</p>
                <ChoiceGroup subtitle="Motion graphics e animações?" selected={answers.motion} onSelect={(value) => choose("motion", value)} options={[
                  { value: "nenhum", label: motionLabels.nenhum, detail: "Só cortes e transições simples." },
                  { value: "simples", label: motionLabels.simples, detail: "Discreto, sem exagero: títulos e lower thirds." },
                  { value: "elaborado", label: motionLabels.elaborado, detail: "Bastante movimento onde der; o editor decide onde entra." },
                ]} />
                {answers.motion && answers.motion !== "nenhum" && <ChoiceGroup subtitle="Você já tem identidade visual pronta?" selected={answers.identidadeVisual} onSelect={(value) => choose("identidadeVisual", value)} options={[
                  { value: "pronta-organizada", label: identidadeLabels["pronta-organizada"], detail: "Fontes, cores e elementos entregues; é só aplicar." },
                  { value: "pronta-desorganizada", label: identidadeLabels["pronta-desorganizada"], detail: "Existe um estilo, mas os arquivos vêm soltos e incompletos." },
                  { value: "criar", label: identidadeLabels.criar, detail: "Começar do zero: fontes, cores, ideias e referências." },
                ]} />}
                <ChoiceGroup subtitle="Correção de cor?" selected={answers.cor} onSelect={(value) => choose("cor", value)} options={[
                  { value: "nenhuma", label: corLabels.nenhuma, detail: "Só o ajuste mínimo para não entregar cru." },
                  { value: "simples", label: corLabels.simples, detail: "Equilibrar exposição e cor entre as cenas." },
                  { value: "look", label: corLabels.look, detail: "Identidade visual de cor elaborada." },
                ]} /></>}

              {answers.categoria === "youtube-longform" && step === 5 && <><h3>ÁUDIO<br />E REVISÕES</h3><p className="question-help">O acabamento sonoro e quantas rodadas de ajuste estão inclusas.</p>
                <ChoiceGroup subtitle="Tratamento de áudio?" selected={answers.audio} onSelect={(value) => choose("audio", value)} options={[
                  { value: "basico", label: audioLabels.basico, detail: "Limpeza e volume da voz, sem trilha elaborada." },
                  { value: "moderado", label: audioLabels.moderado, detail: "Trilha e efeitos sonoros encaixados e ajustados." },
                  { value: "completo", label: audioLabels.completo, detail: "Design sonoro e mixagem do zero." },
                ]} />
                <div className="question-group">
                  <p className="question-subtitle">Quantas rodadas de revisão inclusas?</p>
                  <div className="duration-chips duration-chips-revisoes">{([1, 2, 3] as const).map((value) => <button key={value} type="button" className={answers.revisoes === value ? "duration-chip selected" : "duration-chip"} onClick={() => choose("revisoes", toggleChoice(answers.revisoes, value))} aria-pressed={answers.revisoes === value}><strong>{value} {value === 1 ? "rodada" : "rodadas"}</strong><small>{value === 2 ? "padrão de mercado" : value === 1 ? "escopo fechado" : "mais margem de ajuste"}</small><span>{value}<i>×</i></span></button>)}</div>
                </div></>}

              {answers.categoria === "youtube-longform" && step === 6 && <><h3>PARA QUEM<br />É O VÍDEO?</h3><p className="question-help">O uso do vídeo ajusta a referência — com teto, sem multiplicador abusivo.</p>
                <ChoiceGroup subtitle="Tipo de cliente" selected={answers.cliente} onSelect={(value) => choose("cliente", value)} options={[
                  { value: "criador-comecando", label: clienteLabels["criador-comecando"], detail: "Canal pequeno, construindo audiência." },
                  { value: "canal-estabelecido", label: clienteLabels["canal-estabelecido"], detail: "Canal com receita e cadência de publicação." },
                  { value: "empresa-comercial", label: clienteLabels["empresa-comercial"], detail: "Patrocínio, anúncio ou uso comercial." },
                ]} />
                <div className="question-group">
                  <p className="question-subtitle">Extras opcionais <span className="optional">pode marcar vários</span></p>
                  <div className="choice-stack choice-stack-compact">
                    {([
                      { value: "legendas", detail: "Legendas queimadas no vídeo final." },
                      { value: "thumbnail", detail: "Capa do vídeo pronta para publicar." },
                      { value: "cortes-verticais", detail: "Pacote com 3 cortes para Shorts/Reels." },
                    ] as { value: Extra; detail: string }[]).map((extra, index) => (
                      <button key={extra.value} type="button" className={`text-choice ${answers.extras.includes(extra.value) ? "selected" : ""}`} onClick={() => toggleExtra(extra.value)} aria-pressed={answers.extras.includes(extra.value)}>
                        <span className="text-choice-number">0{index + 1}</span>
                        <span><strong>{extraLabels[extra.value]}</strong><small>{extra.detail}</small></span>
                        <span className="choice-check">{answers.extras.includes(extra.value) ? <Check size={16} /> : <ArrowRight size={16} />}</span>
                      </button>
                    ))}
                  </div>
                </div></>}

              {answers.categoria === "youtube-longform" && step === 7 && <><h3>EM QUANTOS DIAS<br />ESSE VÍDEO PRECISA<br />FICAR PRONTO?</h3><p className="question-help">O prazo é uma das variáveis que mais mexem no valor: a FLUI transforma o prazo em carga horária — quantas horas por dia o profissional vai trabalhar — e a urgência cresce com essa carga, sempre nomeada no resultado. Por isso esta etapa pede uma escolha consciente.</p><label className="deadline-input"><span>Tenho um prazo</span><div><input type="number" min="1" placeholder="—" value={answers.prazoDias ?? ""} onChange={(event) => choose("prazoDias", event.target.value ? Number(event.target.value) : undefined)} aria-label="Prazo solicitado em dias" /><span>dias</span></div></label><div className="deadline-choice-row"><button type="button" className={`text-choice deadline-choice-button ${answers.prazoDias === null ? "selected" : ""}`} onClick={() => choose("prazoDias", toggleSemPrazo(answers.prazoDias))} aria-pressed={answers.prazoDias === null}><span className="text-choice-number">—</span><span><strong>Não sei / sem prazo definido</strong></span><span className="choice-check">{answers.prazoDias === null ? <Check size={16} /> : <ArrowRight size={16} />}</span></button><button type="button" className="deadline-info-button" ref={prazoInfoTriggerRef} onClick={() => setPrazoPopupOpen(true)} aria-haspopup="dialog" aria-label="Como a FLUI sugere o prazo"><Info size={15} />Como a FLUI sugere?</button></div>{answers.prazoDias === undefined && <p className="deadline-guidance">Para ver a estimativa, <strong>informe os dias</strong> ou marque <strong>“Não sei / sem prazo definido”</strong>.</p>}<div className="question-actions"><button className="primary-button" onClick={nextStep} disabled={answers.prazoDias === undefined || (answers.prazoDias !== null && answers.prazoDias < 1)}>Ver estimativa <ArrowRight size={18} /></button></div></>}

              {answers.categoria === "videos-curtos" && step === 1 && <><h3>O QUE VAMOS<br />PRECIFICAR?</h3><p className="question-help">Reels, Shorts ou TikTok: avulso ou pacote. Quantidade e origem mudam o trabalho de verdade.</p>
                <ChoiceGroup subtitle="De onde vem o material?" selected={answers.origem} onSelect={(value) => choose("origem", value)} options={[
                  { value: "original", label: origemCurtoLabels.original, detail: "Gravado já pensando no formato vertical curto." },
                  { value: "corte", label: origemCurtoLabels.corte, detail: "O editor encontra os melhores momentos." },
                  { value: "adaptacao", label: origemCurtoLabels.adaptacao, detail: "Reaproveitar um conteúdo que já existe." },
                ]} />
                <div className="question-group">
                  <p className="question-subtitle">Quantos vídeos?</p>
                  <div className="duration-chips quantity-chips">{[1, 4, 8, 12, 20, 30].map((value) => <button key={value} type="button" className={answers.quantidadeVideos === value ? "duration-chip selected" : "duration-chip"} onClick={() => choose("quantidadeVideos", toggleChoice(answers.quantidadeVideos, value))} aria-pressed={answers.quantidadeVideos === value}><strong>{value === 1 ? "Avulso" : "Pacote"}</strong><small>{value === 1 ? "um vídeo" : "vídeos no lote"}</small><span>{value}<i>×</i></span></button>)}</div>
                  <label className="exact-duration"><span>Ou digite a quantidade exata:</span><div><input type="number" inputMode="numeric" min="1" max="60" value={answers.quantidadeVideos ?? ""} onChange={(event) => choose("quantidadeVideos", event.target.value ? Number(event.target.value) : undefined)} aria-label="Quantidade exata de vídeos" /><span>vídeos</span></div></label>
                </div>
                <div className="question-group">
                  <p className="question-subtitle">Duração média de cada vídeo pronto</p>
                  <div className="duration-chips quantity-chips">{[15, 30, 45, 60, 90, 180].map((value) => <button key={value} type="button" className={answers.duracaoSegundos === value ? "duration-chip selected" : "duration-chip"} onClick={() => choose("duracaoSegundos", toggleChoice(answers.duracaoSegundos, value))} aria-pressed={answers.duracaoSegundos === value}><strong>{value === 180 ? "Até 3 min" : `${value} segundos`}</strong><small>duração média final</small><span>{value}<i>s</i></span></button>)}</div>
                </div></>}

              {answers.categoria === "videos-curtos" && step === 2 && <><h3>MATERIAL<br />E IDEIA</h3><p className="question-help">O ponto de partida e quem constrói o gancho dos primeiros segundos.</p>
                <ChoiceGroup subtitle="Como está o material?" selected={answers.material} onSelect={(value) => choose("material", value)} options={[
                  { value: "organizado", label: materialLabels.organizado, detail: "Separado e fácil de encontrar." },
                  { value: "parcial", label: materialLabels.parcial, detail: "Existe, mas precisa de triagem." },
                  { value: "desorganizado", label: materialLabels.desorganizado, detail: "Muito material solto, sem seleção." },
                ]} />
                <ChoiceGroup subtitle="Ideia e gancho" selected={answers.gancho} onSelect={(value) => choose("gancho", value)} options={[
                  { value: "pronto", label: ganchoLabels.pronto, detail: "A abertura e a estrutura já vêm definidas." },
                  { value: "topicos", label: ganchoLabels.topicos, detail: "Você traz os tópicos; o editor monta a ordem." },
                  { value: "editor", label: ganchoLabels.editor, detail: "O editor encontra ou cria a abertura." },
                ]} />
                {(answers.quantidadeVideos ?? 1) > 1 && <ChoiceGroup subtitle="Os vídeos se repetem em formato?" selected={answers.repeticao} onSelect={(value) => choose("repeticao", value)} options={[
                  { value: "unico", label: repeticaoLabels.unico, detail: "Sem reaproveitar identidade ou estrutura." },
                  { value: "serie", label: repeticaoLabels.serie, detail: "Mesma identidade, conteúdos diferentes." },
                  { value: "template", label: repeticaoLabels.template, detail: "Formato padronizado para ganhar escala." },
                ]} />}</>}

              {answers.categoria === "videos-curtos" && step === 3 && <><h3>ACABAMENTO<br />QUE PRENDE</h3><p className="question-help">Legenda, motion e imagens de apoio — o que segura a atenção no feed.</p>
                <ChoiceGroup subtitle="Legenda" selected={answers.legenda} onSelect={(value) => choose("legenda", value)} options={[
                  { value: "nenhuma", label: legendaLabels.nenhuma, detail: "Só o vídeo e o áudio." },
                  { value: "simples", label: legendaLabels.simples, detail: "Legenda limpa, revisada pelo editor." },
                  { value: "animada", label: legendaLabels.animada, detail: "Palavra a palavra, no ritmo da fala." },
                ]} />
                <ChoiceGroup subtitle="Motion e elementos" selected={answers.motion} onSelect={(value) => choose("motion", value)} options={[
                  { value: "nenhum", label: motionLabels.nenhum, detail: "Só cortes e zooms simples." },
                  { value: "simples", label: motionLabels.simples, detail: "Discreto, sem exagero: títulos e destaques." },
                  { value: "elaborado", label: motionLabels.elaborado, detail: "Bastante movimento onde der; o editor decide onde entra." },
                ]} />
                {((answers.motion && answers.motion !== "nenhum") || answers.legenda === "animada") && <ChoiceGroup subtitle="Você já tem identidade visual pronta?" selected={answers.identidadeVisual} onSelect={(value) => choose("identidadeVisual", value)} options={[
                  { value: "pronta-organizada", label: identidadeLabels["pronta-organizada"], detail: "Fontes, cores e elementos entregues; é só aplicar." },
                  { value: "pronta-desorganizada", label: identidadeLabels["pronta-desorganizada"], detail: "Existe um estilo, mas os arquivos vêm soltos e incompletos." },
                  { value: "criar", label: identidadeLabels.criar, detail: "Começar do zero, uma vez para o lote inteiro." },
                ]} />}
                <ChoiceGroup subtitle="B-roll (imagens de apoio)" selected={answers.broll} onSelect={(value) => choose("broll", value)} options={[
                  { value: "nenhum", label: brollLabels.nenhum, detail: "Só o material principal na tela." },
                  { value: "fornecido", label: brollLabels.fornecido, detail: "Você entrega; o editor insere." },
                  { value: "editor-busca", label: brollLabels["editor-busca"], detail: "O editor pesquisa e seleciona." },
                ]} /></>}

              {answers.categoria === "videos-curtos" && step === 4 && <><h3>ÁUDIO, COR<br />E REVISÕES</h3><p className="question-help">O acabamento final e quantas rodadas de ajuste estão inclusas por vídeo.</p>
                <ChoiceGroup subtitle="Tratamento de áudio" selected={answers.audio} onSelect={(value) => choose("audio", value)} options={[
                  { value: "basico", label: audioLabels.basico, detail: "Limpeza e volume da voz." },
                  { value: "moderado", label: audioLabels.moderado, detail: "Trilha e efeitos encaixados." },
                  { value: "completo", label: audioLabels.completo, detail: "Design sonoro e mixagem do zero." },
                ]} />
                <ChoiceGroup subtitle="Correção de cor" selected={answers.cor} onSelect={(value) => choose("cor", value)} options={[
                  { value: "nenhuma", label: corLabels.nenhuma, detail: "Só o ajuste mínimo." },
                  { value: "simples", label: corLabels.simples, detail: "Equilibrar exposição e cor." },
                  { value: "look", label: corLabels.look, detail: "Identidade visual de cor elaborada." },
                ]} />
                <div className="question-group">
                  <p className="question-subtitle">Revisões inclusas por vídeo</p>
                  <div className="duration-chips duration-chips-revisoes">{([1, 2, 3] as const).map((value) => <button key={value} type="button" className={answers.revisoes === value ? "duration-chip selected" : "duration-chip"} onClick={() => choose("revisoes", toggleChoice(answers.revisoes, value))} aria-pressed={answers.revisoes === value}><strong>{value} {value === 1 ? "rodada" : "rodadas"}</strong><small>{value === 2 ? "padrão" : value === 1 ? "escopo fechado" : "mais margem"}</small><span>{value}<i>×</i></span></button>)}</div>
                </div></>}

              {answers.categoria === "videos-curtos" && step === 5 && <><h3>PARA QUEM<br />SÃO OS VÍDEOS?</h3><p className="question-help">O uso ajusta a referência com teto. O prazo é uma das variáveis que mais mexem no valor: a FLUI transforma o prazo em carga horária — quantas horas por dia o profissional vai trabalhar — e a urgência cresce com essa carga, sempre nomeada no resultado. Por isso ele pede uma escolha consciente, separada da cadência de entrega.</p>
                <ChoiceGroup subtitle="Tipo de cliente" selected={answers.cliente} onSelect={(value) => choose("cliente", value)} options={[
                  { value: "criador-comecando", label: clienteCurtoLabels["criador-comecando"], detail: "Perfil pequeno, construindo audiência." },
                  { value: "canal-estabelecido", label: clienteCurtoLabels["canal-estabelecido"], detail: "Audiência, receita ou cadência de publicação." },
                  { value: "empresa-comercial", label: clienteCurtoLabels["empresa-comercial"], detail: "Anúncio, campanha ou uso comercial." },
                ]} />
                {(answers.quantidadeVideos ?? 1) > 1 && <ChoiceGroup subtitle="Como o lote será entregue?" selected={answers.cadenciaEntrega} onSelect={(value) => choose("cadenciaEntrega", value)} options={[
                  { value: "tudo-junto", label: cadenciaLabels["tudo-junto"], detail: "Todos os vídeos de uma vez." },
                  { value: "semanal", label: cadenciaLabels.semanal, detail: "Lotes semanais ao longo do período." },
                  { value: "ao-longo-do-mes", label: cadenciaLabels["ao-longo-do-mes"], detail: "Entregas distribuídas no mês." },
                ]} />}
                <label className="deadline-input"><span>Tenho um prazo total</span><div><input type="number" inputMode="numeric" min="1" placeholder="—" value={answers.prazoDias ?? ""} onChange={(event) => choose("prazoDias", event.target.value ? Number(event.target.value) : undefined)} aria-label="Prazo total em dias" /><span>dias</span></div></label>
                <div className="deadline-choice-row"><button type="button" className={`text-choice deadline-choice-button ${answers.prazoDias === null ? "selected" : ""}`} onClick={() => choose("prazoDias", toggleSemPrazo(answers.prazoDias))} aria-pressed={answers.prazoDias === null}><span className="text-choice-number">—</span><span><strong>Não sei / sem prazo definido</strong></span><span className="choice-check">{answers.prazoDias === null ? <Check size={16} /> : <ArrowRight size={16} />}</span></button><button type="button" className="deadline-info-button" ref={prazoInfoTriggerRef} onClick={() => setPrazoPopupOpen(true)} aria-haspopup="dialog" aria-label="Como a FLUI sugere o prazo"><Info size={15} />Como a FLUI sugere?</button></div>
                {answers.prazoDias === undefined && <p className="deadline-guidance">Para continuar, <strong>informe os dias</strong> ou marque <strong>“Não sei / sem prazo definido”</strong>.</p>}</>}

              {answers.categoria === "videos-curtos" && step === 6 && <><h3>EXTRAS<br />OPCIONAIS</h3><p className="question-help">Só marque o que realmente faz parte do escopo. Publicação e estratégia não estão escondidas no preço de edição.</p>
                <div className="question-group">
                  <p className="question-subtitle">Extras <span className="optional">pode marcar vários ou nenhum</span></p>
                  <div className="choice-stack choice-stack-compact">
                    {([
                      { value: "capa-personalizada", detail: "Capa pensada para cada vídeo." },
                      { value: "roteiros-completos", detail: "Roteiro completo de todos os vídeos." },
                      { value: "versoes-adicionais", detail: "Outro formato, idioma ou versão." },
                      { value: "arquivos-editaveis", detail: "Projeto aberto para editar depois." },
                    ] as { value: ExtraCurto; detail: string }[]).map((extra, index) => (
                      <button key={extra.value} type="button" className={`text-choice ${answers.extrasCurtos.includes(extra.value) ? "selected" : ""}`} onClick={() => toggleExtraCurto(extra.value)} aria-pressed={answers.extrasCurtos.includes(extra.value)}>
                        <span className="text-choice-number">0{index + 1}</span>
                        <span><strong>{extraCurtoLabels[extra.value]}</strong><small>{extra.detail}</small></span>
                        <span className="choice-check">{answers.extrasCurtos.includes(extra.value) ? <Check size={16} /> : <ArrowRight size={16} />}</span>
                      </button>
                    ))}
                  </div>
                </div></>}

              {answers.categoria === "videos-curtos" && step === 6 && answers.prazoDias === undefined && <p className="deadline-guidance">Antes do resultado, volte uma etapa e <strong>informe o prazo</strong> ou marque <strong>“Não sei / sem prazo definido”</strong>.</p>}
              {stepError && <p className="form-error" role="alert">{stepError}</p>}
              {!(answers.categoria === "youtube-longform" && step === 7) && <div className="question-actions compact"><button className="primary-button" onClick={nextStep} disabled={answers.categoria === "videos-curtos" && (step === 5 || step === 6) && (answers.prazoDias === undefined || (answers.prazoDias !== null && answers.prazoDias < 1))}>{step === totalSteps ? "Ver estimativa" : "Continuar"} <ArrowRight size={18} /></button></div>}
            </div>}

            {step === 8 && <div className="processing-state step-enter"><div className="processing-orbit"><span /><span /><span /></div><p className="eyebrow">FLUI / ENGINE</p><h3>ANALISANDO<br />O PROJETO<span>...</span></h3><p>Estimando as horas de cada etapa para dimensionar o esforço necessário.</p></div>}

            {step === 9 && result && <div className="result-preview step-enter"><div className="result-preview-kicker"><span>RESULTADO PRONTO · ESTIMATIVA BETA</span><span>{totalSteps.toString().padStart(2, "0")} / {totalSteps.toString().padStart(2, "0")}</span></div><h3>O VALOR DO<br /><em>SEU PROJETO.</em></h3><div className="result-mini"><span>EQUILÍBRIO · {result.categoria === "videos-curtos" && (result.quantidadeVideos ?? 1) > 1 ? `TOTAL DE ${result.quantidadeVideos} VÍDEOS` : "PREÇO DE REFERÊNCIA"}</span><strong className={priceLengthClass(result.precos.equilibrio)}>{formatCurrency(result.precos.equilibrio)}</strong></div><div className="result-mini-range"><span>ECONOMIA <b className={priceLengthClass(result.precos.economia)}>{formatCurrency(result.precos.economia)}</b></span><span>EXPERIÊNCIA <b className={priceLengthClass(result.precos.experiencia)}>{formatCurrency(result.precos.experiencia)}</b></span><span>HORAS ESTIMADAS <b>≈ {formatHours(result.horas.central)}</b></span>{result.precosPorVideo && (result.quantidadeVideos ?? 1) > 1 && <span>MÉDIA POR VÍDEO <b>{formatCurrency(result.precosPorVideo.equilibrio)}</b></span>}</div><button className="primary-button" onClick={() => document.getElementById("resultado")?.scrollIntoView({ behavior: "smooth", block: "start" })}>Ver resultado completo <ArrowDownRight size={18} /></button><button className="line-button" onClick={resetCalculator}><FilePlus2 size={16} />Calcular outro projeto</button></div>}
          </div>
        </div>
      </section>

      {step === 9 && result && <section id="resultado" className="result-section section-pad">
        <div className="section-index"><span>{pagina === "calcular" ? "02" : "04"}</span><span>RESULTADO</span></div>
        <div className="result-header"><div><p className="kicker">UMA LEITURA DO SEU ESCOPO</p><h2>O valor do<br /><em>seu projeto.</em></h2><p className="beta-badge">Estimativa beta · {result.modeloVersao}</p></div><div className="result-header-actions"><button className="line-button" onClick={() => { if (origemProjetoSalvo) { try { window.sessionStorage.removeItem(CHAVE_RESULTADO_ABERTO); } catch { /* segue como rascunho */ } setOrigemProjetoSalvo(false); } setStep(1); window.setTimeout(() => document.getElementById("calculadora")?.scrollIntoView({ behavior: "smooth" }), 30); }}><Pencil size={16} />Ajustar respostas</button><button className="line-button" onClick={resetCalculator}><FilePlus2 size={16} />Calcular novo projeto</button><button className="primary-button" onClick={openSave}><Save size={17} />Salvar projeto</button></div></div>
        <div className="result-board">
          <div className="result-typical"><span className="result-label">EQUILÍBRIO · {result.categoria === "videos-curtos" && (result.quantidadeVideos ?? 1) > 1 ? `TOTAL DO LOTE · ${result.quantidadeVideos} VÍDEOS` : "PREÇO DE REFERÊNCIA"}</span><strong className={priceLengthClass(result.precos.equilibrio)}>{formatCurrency(result.precos.equilibrio)}</strong>{result.precosPorVideo && (result.quantidadeVideos ?? 1) > 1 && <p className="result-per-video">≈ {formatCurrency(result.precosPorVideo.equilibrio)} por vídeo · {formatHours(result.horasPorVideo ?? 0)} médias por vídeo</p>}<p>≈ {formatHours(result.horas.central)} de trabalho (estimamos entre {formatHours(result.horas.min)} e {formatHours(result.horas.max)}), a {formatCurrency(result.taxaAplicada.equilibrio)}/h de um editor intermediário. É a referência para negociar com clareza — não um preço fixo.</p></div>
          <div className="result-range">
            <div><span>ECONOMIA</span><strong className={priceLengthClass(result.precos.economia)}>{formatCurrency(result.precos.economia)}</strong><small>Editor iniciante, portfólio em construção · {formatCurrency(result.taxaAplicada.economia)}/h{result.precosPorVideo && (result.quantidadeVideos ?? 1) > 1 ? ` · ${formatCurrency(result.precosPorVideo.economia)}/vídeo` : ""}</small></div>
            <div className="range-recommended"><span>EQUILÍBRIO · REFERÊNCIA</span><strong className={priceLengthClass(result.precos.equilibrio)}>{formatCurrency(result.precos.equilibrio)}</strong><small>Editor intermediário, experiência comprovada · {formatCurrency(result.taxaAplicada.equilibrio)}/h{result.precosPorVideo && (result.quantidadeVideos ?? 1) > 1 ? ` · ${formatCurrency(result.precosPorVideo.equilibrio)}/vídeo` : ""}</small></div>
            <div><span>EXPERIÊNCIA</span><strong className={priceLengthClass(result.precos.experiencia)}>{formatCurrency(result.precos.experiencia)}</strong><small>Editor experiente ou especialista · {formatCurrency(result.taxaAplicada.experiencia)}/h{result.precosPorVideo && (result.quantidadeVideos ?? 1) > 1 ? ` · ${formatCurrency(result.precosPorVideo.experiencia)}/vídeo` : ""}</small></div>
          </div>
        </div>

        {(result.cargaHoraria || result.dificuldade) && <div className="workload-strip" aria-label="Esforço, prazo, carga horária e dificuldade">
          <div><span>HORAS ESTIMADAS</span><strong>≈ {formatHours(result.horas.central)}</strong><small>faixa de {formatHours(result.horas.min)} a {formatHours(result.horas.max)}</small></div>
          {result.cargaHoraria && <div><span>{result.cargaHoraria.origemPrazo === "informado" ? "PRAZO INFORMADO" : "PRAZO SUGERIDO PELA FLUI"}</span><strong>{result.cargaHoraria.prazoDias} {result.cargaHoraria.prazoDias === 1 ? "dia" : "dias"}</strong><small>{result.cargaHoraria.origemPrazo === "informado" ? "prazo que você deu ao profissional" : "referência saudável, sem urgência escondida"}</small></div>}
          {result.cargaHoraria && <div className={result.cargaHoraria.nivel === "emergencia" ? "workload-alert" : ""}><span>CARGA HORÁRIA</span><strong>≈ {formatHours(result.cargaHoraria.horasPorDia)}/dia</strong><small>{cargaLabels[result.cargaHoraria.nivel]}{result.cargaHoraria.adicionalPercentual > 0 ? ` · urgência +${Math.round(result.cargaHoraria.adicionalPercentual * 100)}%` : " · sem adicional de urgência"}</small></div>}
          {result.dificuldade && <div><span>DIFICULDADE</span><strong>{dificuldadeLabels[result.dificuldade.nivel]} · {result.dificuldade.indice}/100</strong><small>{result.dificuldade.adicionalPercentual >= 0.01 ? `prêmio de risco +${Math.round(result.dificuldade.adicionalPercentual * 100)}%` : "sem prêmio relevante"}{result.dificuldade.motivos.length > 0 ? ` · ${result.dificuldade.motivos.slice(0, 2).join(", ")}` : ""}</small></div>}
        </div>}
        {result.cargaHoraria && result.cargaHoraria.horasPorDia > 14 && <p className="workload-warning" role="alert"><Zap size={16} /><span><strong>Alerta de viabilidade:</strong> pelas premissas, ≈ {formatHours(result.cargaHoraria.horasPorDia)} por dia tende a não caber para uma pessoa só sem perda de qualidade — é emergência ou equipe. Leitura de risco da estimativa, não garantia.</span></p>}
        {result.ajusteCliente.multiplicador !== 1 && <p className="urgency-note"><Info size={15} />Ajuste de cliente incluído: {result.ajusteCliente.rotulo}.</p>}
        {result.urgencia && result.urgencia.adicionalPercentual > 0 && <p className="urgency-note"><Zap size={15} />Adicional de urgência incluído: +{Math.round(result.urgencia.adicionalPercentual * 100)}% pela carga de ≈ {formatHours(result.cargaHoraria?.horasPorDia ?? result.urgencia.cargaHorasPorDia ?? 0)}/dia no prazo informado de {result.urgencia.prazoPedidoDias} {result.urgencia.prazoPedidoDias === 1 ? "dia" : "dias"}{result.prazoSugerido ? <> (prazo sugerido pela FLUI: {result.prazoSugerido.dias} dias corridos)</> : null}.</p>}
        {result.urgencia && result.urgencia.adicionalPercentual === 0 && <p className="urgency-note"><Clock3 size={15} />Prazo informado de {result.urgencia.prazoPedidoDias} dias pede ≈ {formatHours(result.cargaHoraria?.horasPorDia ?? 0)}/dia — pelas premissas, cabe com folga, sem adicional de urgência{result.prazoSugerido ? <> (sugerido pela FLUI: {result.prazoSugerido.dias} dias corridos)</> : null}.</p>}
        {!result.urgencia && <p className="urgency-note urgency-note-sugerido"><Clock3 size={15} /><span><strong>Prazo sugerido pela FLUI: {result.prazoSugerido?.dias} dias corridos</strong> para esse {result.prazoSugerido?.rotulo} — cerca de {formatHours(result.cargaHoraria?.horasPorDia ?? 0)} por dia de trabalho. Estimativa sem adicional de urgência; se precisar antes, ajuste o prazo para ver o impacto na carga e no valor.</span></p>}

        <div className="result-details">
          <div className="result-panel">
            <p className="kicker">HORAS POR ETAPA</p>
            <dl className="breakdown-list">
              {result.etapas.map((etapa) => (
                <div key={etapa.rotulo}>
                  <dt>{etapa.rotulo}<small>{etapa.detalhe}</small></dt>
                  <dd>{etapa.horas !== undefined ? formatHours(etapa.horas) : "—"}</dd>
                </div>
              ))}
              <div className="breakdown-total">
                <dt>Total estimado<small>faixa de {formatHours(result.horas.min)} a {formatHours(result.horas.max)}{result.horasPorVideo && (result.quantidadeVideos ?? 1) > 1 ? ` · média de ${formatHours(result.horasPorVideo)} por vídeo` : ""}</small></dt>
                <dd>≈ {formatHours(result.horas.central)}</dd>
              </div>
            </dl>
          </div>
          <div className="result-panel">
            <p className="kicker">CONFIANÇA DA ESTIMATIVA</p>
            <p className="confidence-level">{confiancaLabels[result.confianca.nivel]} <span>· {result.confianca.pontuacao}/100</span></p>
            {result.confianca.motivos.length > 0
              ? <ul className="confidence-reasons">{result.confianca.motivos.map((motivo) => <li key={motivo}>{motivo}</li>)}</ul>
              : <p className="confidence-note">Nenhum fator reduzindo a confiança neste escopo.</p>}
            <p className="explanation-text">{result.explicacao}</p>
          </div>
        </div>

        {result.avisos.map((aviso) => <div className="transparency-note" key={aviso}><Info size={18} /><p>{aviso}</p></div>)}
        <div className="transparency-note"><Info size={18} /><p>Estimativa beta: os parâmetros ainda estão sendo calibrados com projetos reais. Use como referência para negociar, não como preço fixo de mercado.</p></div>

        <div className="result-cta"><div><p className="kicker">PRÓXIMO MOVIMENTO</p><h3>Quer transformar<br />essa estimativa em um projeto?</h3><p>Entre na lista de espera e seja avisado quando a FLUI abrir para contratar nessa faixa.</p></div><button className="primary-button" onClick={() => (pagina === "inicio" ? scrollTo("waitlist") : navigate("/#waitlist"))}>Entrar na lista de espera <ArrowUpRight size={18} /></button></div>
        <div className="feedback-block"><div><p className="kicker">CONTRIBUA COM A CALIBRAÇÃO</p><h3>Você já executou<br />um projeto parecido?</h3><p>Relate quanto foi cobrado ou pago. O relato é privado — só você e a FLUI veem — e ajuda a calibrar a estimativa beta com projetos reais.</p></div>{reportSent ? <div className="feedback-success"><Check size={20} /><strong>Relato enviado para a FLUI.</strong><span>Obrigado por ajudar a deixar o mercado mais claro.</span><button className="line-button" onClick={() => { navigate("/relatos"); window.scrollTo({ top: 0 }); }}>Ver meus relatos <ArrowRight size={16} /></button></div> : <button className="line-button" onClick={() => setReportOpen((current) => !current)}>Relatar projeto <ArrowRight size={17} /></button>}</div>
        {reportOpen && !reportSent && <form className="feedback-form" onSubmit={handleReportSubmit}><label>Valor cobrado/pago<input required type="number" min="1" placeholder="R$" value={reportPrice} onChange={(event) => setReportPrice(event.target.value)} /></label><label>Observação <span className="optional">opcional</span><textarea rows={2} placeholder="O que mais influenciou esse projeto?" value={reportComment} onChange={(event) => setReportComment(event.target.value)} /></label><button className="small-blue-button" type="submit" disabled={reportBusy}>{reportBusy ? "Enviando…" : authUser ? "Enviar relato privado" : "Entrar e enviar relato"} <ArrowRight size={16} /></button></form>}
      </section>}

      {pagina === "inicio" && <EntendaAFlui numero="05" onCalcular={beginCalculator} />}
      {pagina === "calcular" && <ComoFuncionaOCalculo numero={step === 9 && result ? "03" : "02"} />}

      </>}

      {pagina === "inicio" && <section id="waitlist" className="waitlist-section section-pad">
        <div className="section-index section-index-light"><span>06</span><span>LISTA DE ESPERA</span></div>
        <div className="waitlist-layout">
          <div className="waitlist-copy">
            <p className="kicker">A PRÓXIMA FLUI</p>
            <h2>Lista de espera<br /><em>da FLUI.</em></h2>
            <p className="waitlist-lede">Em breve, o marketplace completo. Match entre quem contrata e quem entrega, com preço transparente desde o primeiro contato.</p>
            <div className="waitlist-count"><strong>{formatarContadorWaitlist(waitlistCount)}</strong><span>NA LISTA</span></div>
            <div className="waitlist-progress">
              <div className="waitlist-progress-fill" style={{ width: `${waitlistCount === null ? 0 : Math.min(100, Math.max(3, (waitlistCount / 1000) * 100))}%` }} />
              <div className="waitlist-milestones">
                <span><i className="yellow-dot" />100 <small>Confirmamos que existe demanda</small></span>
                <span><i className="green-dot" />500 <small>FLUI abre em beta para esse grupo</small></span>
                <span><i className="blue-dot" />1000 <small>Lançamento completo</small></span>
              </div>
            </div>
          </div>
          <div className="waitlist-card">
            <div className="waitlist-card-top"><span>ENTRAR NA LISTA</span><span>FLUI / 2026</span></div>
            {authUser && minhaWaitlist ? (
              <>
                <h3>Você já está<br />na lista.</h3>
                <div className="waitlist-success">
                  <Check size={24} />
                  <strong>Você já está na lista.</strong>
                  <span>Avisaremos {minhaWaitlist.email} quando a próxima etapa abrir. Você entrou como {minhaWaitlist.papel}.</span>
                  <div className="waitlist-success-actions">
                    <button className="draft-reset-button" type="button" onClick={() => { navigate("/conta"); window.scrollTo({ top: 0 }); }}>Gerenciar na minha conta</button>
                  </div>
                </div>
              </>
            ) : waitlistSent ? (
              <>
                <h3>{waitlistOutcome === "duplicado" ? <>Você continua<br />na lista.</> : <>Você está<br />na lista.</>}</h3>
                <div className="waitlist-success">
                  <Check size={24} />
                  <strong>{waitlistOutcome === "duplicado" ? "Esse e-mail já estava na lista — você continua nela." : "Você está na lista."}</strong>
                  <span>{waitlistOutcome === "duplicado" ? "Se ainda não tem conta com ele, você pode criar agora para salvar projetos e relatos." : "Quando a próxima etapa abrir, avisaremos por e-mail. Quer também salvar projetos e relatos? Crie sua conta com o mesmo e-mail — a calculadora continua livre, com ou sem conta."}</span>
                  {!authUser && !waitlistConviteDispensado && (
                    <div className="waitlist-success-actions">
                      <button className="primary-button full-button" type="button" onClick={() => openProfileFromWaitlist("cadastrar")}>Criar conta com este e-mail <ArrowRight size={18} /></button>
                      {waitlistOutcome === "duplicado" && (
                        <button className="draft-reset-button" type="button" onClick={() => openProfileFromWaitlist("entrar")}>Já tenho conta</button>
                      )}
                      <button className="back-link" type="button" onClick={() => setWaitlistConviteDispensado(true)}>Agora não</button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <h3>{authUser ? <>Entrar<br />na lista.</> : <>De que lado<br />você está?</>}</h3>
                <div className="role-toggle">
                  <button className={waitlistRole === "contratante" ? "active" : ""} onClick={() => setWaitlistRole("contratante")} type="button">Contratante</button>
                  <button className={waitlistRole === "prestador" ? "active" : ""} onClick={() => setWaitlistRole("prestador")} type="button">Prestador</button>
                </div>
                <form onSubmit={handleWaitlistSubmit}>
                  {authUser ? (
                    <p className="waitlist-account-email">Usaremos o e-mail da sua conta: {authUser.email}. De que lado você está nessa próxima etapa?</p>
                  ) : (
                    <>
                      <label htmlFor="waitlist-email">Seu melhor e-mail</label>
                      <div className="email-field"><Mail size={17} /><input id="waitlist-email" type="email" placeholder="seu@email.com" value={waitlistEmail} onChange={(event) => setWaitlistEmail(event.target.value)} /></div>
                    </>
                  )}
                  <label className="waitlist-consent"><input type="checkbox" checked={waitlistConsent} onChange={(event) => setWaitlistConsent(event.target.checked)} /><span>Aceito que a FLUI guarde meu e-mail para avisar sobre o lançamento, conforme a <Link href="/privacidade">Política de Privacidade</Link>.</span></label>
                  {waitlistError && <p className="form-error" role="alert">{waitlistError}</p>}
                  <button className="primary-button full-button" type="submit" disabled={waitlistBusy}>{waitlistBusy ? "Entrando…" : authUser ? "Entrar na lista com minha conta" : "Entrar"} <ArrowRight size={18} /></button>
                </form>
              </>
            )}
            <p className="card-footnote"><span className="yellow-dot" />Sem spam. Só notícias sobre a próxima FLUI.</p>
          </div>
        </div>
      </section>}

      {(pagina === "projetos" || pagina === "relatos" || pagina === "conta") && (
        <AccountSections
          pagina={pagina}
          authUser={authUser}
          profile={profile}
          projects={projects}
          reports={reports}
          dashboardLoading={dashboardLoading}
          deleteConfirm={deleteConfirm}
          waitlistEstado={minhaWaitlist}
          waitlistStatus={minhaWaitlistStatus}
          onOpenProfile={openProfile}
          onNovoProjeto={resetCalculator}
          onRelatar={() => { navigate("/calcular"); window.scrollTo({ top: 0 }); }}
          onAbrirProjeto={setDetailProject}
          onRenomearProjeto={abrirRenomear}
          onLogout={() => void logout()}
          onDeleteData={(sairDaLista) => void handleDeleteData(sairDaLista)}
          onEntrarLista={handleEntrarListaConta}
          onTrocarPapelLista={handleTrocarPapelLista}
          onSairLista={handleSairLista}
        />
      )}

      <footer className="site-footer"><div className="footer-brand"><span className="brand-symbol"><img src={LOGO_IMAGE} alt="" /></span></div><p>Clareza para o trabalho criativo.</p><div className="footer-meta"><a className="footer-social" href="https://www.instagram.com/afluibrasil/" target="_blank" rel="noopener noreferrer" aria-label="Instagram da FLUI: @afluibrasil (abre em nova aba)"><Instagram size={14} aria-hidden="true" /><span>@afluibrasil</span></a><Link href="/faq">Perguntas frequentes</Link><Link href="/privacidade">Privacidade</Link><span>PRICE ENGINE / MVP</span><span>© 2026 FLUI</span></div></footer>

      {prazoPopupOpen && <div className="modal-layer" role="dialog" aria-modal="true" aria-labelledby="prazo-popup-titulo"><button className="modal-scrim" onClick={() => setPrazoPopupOpen(false)} aria-label="Fechar explicação do prazo sugerido" /><div className="info-modal deadline-popup"><div className="modal-top"><span>FLUI / PRAZO SUGERIDO</span><button className="icon-button" ref={prazoPopupCloseRef} onClick={() => setPrazoPopupOpen(false)} aria-label="Fechar"><X size={19} /></button></div><p className="deadline-popup-kicker">SEM PRAZO DEFINIDO</p><h3 id="prazo-popup-titulo">{prazoSugeridoAtual ? <>{prazoSugeridoAtual.dias} dias<br />corridos.</> : <>Um prazo<br />saudável.</>}</h3><p className="deadline-popup-text">{prazoSugeridoAtual ? <>Para esse {prazoSugeridoAtual.rotulo}, a FLUI sugere <strong>{prazoSugeridoAtual.dias} dias corridos</strong> a partir da duração, da complexidade e do esforço estimado{answers.categoria === "videos-curtos" && (answers.quantidadeVideos ?? 1) > 1 ? ", já contando a quantidade do pacote e a cadência de entrega" : ""}.</> : "A FLUI sugere um prazo saudável a partir da duração, da complexidade e do esforço estimado desse escopo."}</p><p className="deadline-popup-text">É uma referência para quem não sabe quanto tempo dar ao profissional — <strong>não é um prazo imposto</strong> e a estimativa fica <strong>sem adicional de urgência</strong>. Se você precisar antes disso, informe o seu prazo e a FLUI mostra o impacto no valor.</p><button className="small-blue-button" onClick={() => setPrazoPopupOpen(false)}>Entendi <Check size={16} /></button></div></div>}

      {howItWorksOpen && <div className="modal-layer" role="dialog" aria-modal="true" aria-label="Como a estimativa funciona"><button className="modal-scrim" onClick={() => setHowItWorksOpen(false)} aria-label="Fechar explicação" /><div className="info-modal"><div className="modal-top"><span>GUIA RÁPIDO</span><button className="icon-button" onClick={() => setHowItWorksOpen(false)} aria-label="Fechar"><X size={19} /></button></div><h3>Esforço primeiro,<br />preço depois.</h3><div className="guide-list"><div><span>01</span><strong>Esforço e dificuldade</strong><p>Organização, decupagem do bruto, montagem, áudio, motion e revisões viram horas por etapa. Projeto difícil também carrega um prêmio de risco nomeado, com teto: exige mais decisão e tem menos margem para retrabalho.</p></div><div><span>02</span><strong>Experiência e carga horária</strong><p>As taxas são Economia R$ 35/h, Equilíbrio R$ 55/h e Experiência R$ 90/h. O prazo vira carga: horas estimadas divididas pelos dias. Até cerca de 5,5h/dia é saudável; acima disso a urgência cresce, e acima de 14h/dia é emergência ou equipe.</p></div><div><span>03</span><strong>Estimativa beta</strong><p>Os parâmetros ainda estão sendo calibrados com projetos reais — por isso mostramos confiança, faixa de horas e o breakdown completo.</p></div></div><button className="small-blue-button" onClick={() => setHowItWorksOpen(false)}>Entendi <Check size={16} /></button></div></div>}

      {profileOpen && <div className="modal-layer" role="dialog" aria-modal="true" aria-label="Conta FLUI"><button className="modal-scrim" onClick={() => setProfileOpen(false)} aria-label="Fechar janela" /><div className="auth-modal"><div className="modal-top"><span>FLUI / CONTA</span><button className="icon-button" onClick={() => setProfileOpen(false)} aria-label="Fechar"><X size={19} /></button></div><div className="auth-mark"><img src={LOGO_IMAGE} alt="" /></div>
        <h3>{authMode === "cadastrar" ? (pendingSave ? "Salve essa estimativa." : "Crie sua conta.") : authMode === "recuperar" ? "Recuperar senha." : authMode === "nova-senha" ? "Nova senha." : "Bem-vindo de volta."}</h3>
        <p>{!supabaseConfigurado ? AVISO_SEM_SUPABASE : authMode === "cadastrar" ? "Conta de verdade: seus projetos e relatos ficam salvos e você acessa de qualquer dispositivo. A calculadora continua livre, sem conta." : authMode === "recuperar" ? "Digite seu e-mail e enviamos um link para criar uma nova senha." : authMode === "nova-senha" ? "Escolha uma nova senha para a sua conta FLUI." : "Entre para ver seus projetos salvos e seus relatos privados."}</p>
        <form onSubmit={handleAuthSubmit}>
          {authMode === "cadastrar" && <label htmlFor="profile-name">Nome <span className="optional">opcional</span><input id="profile-name" type="text" placeholder="Como podemos te chamar?" value={profileName} onChange={(event) => setProfileName(event.target.value)} /></label>}
          {pendingSave && authMode !== "recuperar" && authMode !== "nova-senha" && <label htmlFor="profile-title">Nome do projeto<input id="profile-title" type="text" maxLength={TITULO_PROJETO_MAX} placeholder={tituloSugeridoAtual()} value={profileTitle} onChange={(event) => setProfileTitle(event.target.value)} /></label>}
          {authMode !== "nova-senha" && <label htmlFor="profile-email">E-mail<input id="profile-email" autoFocus type="email" placeholder="seu@email.com" value={profileEmail} onChange={(event) => setProfileEmail(event.target.value)} /></label>}
          {authMode !== "recuperar" && <label htmlFor="profile-password">{authMode === "nova-senha" ? "Nova senha" : "Senha"}<input id="profile-password" type="password" autoComplete={authMode === "cadastrar" || authMode === "nova-senha" ? "new-password" : "current-password"} placeholder="••••••••" value={profilePassword} onChange={(event) => setProfilePassword(event.target.value)} /></label>}
          {authMode === "cadastrar" && <>
            <div>
              <p className="question-subtitle">De que lado você está?</p>
              <div className="role-toggle"><button className={profileRole === "contratante" ? "active" : ""} onClick={() => setProfileRole("contratante")} type="button">Contratante</button><button className={profileRole === "prestador" ? "active" : ""} onClick={() => setProfileRole("prestador")} type="button">Prestador</button></div>
            </div>
            <label className="consent-line"><input type="checkbox" checked={profileConsent} onChange={(event) => setProfileConsent(event.target.checked)} /><span>Aceito que a FLUI guarde meus dados para manter minha conta, projetos e relatos, conforme a <Link href="/privacidade">Política de Privacidade</Link>.</span></label>
            <label className="consent-line"><input type="checkbox" checked={profileWaitlistConsent} onChange={(event) => setProfileWaitlistConsent(event.target.checked)} /><span>Quero entrar também na lista de espera da próxima etapa e receber o aviso de abertura por e-mail. Opcional — posso sair da lista quando quiser.</span></label>
            <p className="auth-consent-note">São dois aceites diferentes: um para manter sua conta, projetos e relatos; outro, opcional, para avisarmos sobre a próxima etapa.</p>
          </>}
          {profileError && <p className="form-error" role="alert">{profileError}</p>}
          {profileNotice && <p className="form-success" role="status">{profileNotice}</p>}
          <button className="primary-button full-button" type="submit" disabled={profileBusy || !supabaseConfigurado}>{profileBusy ? "Aguarde…" : authMode === "cadastrar" ? (pendingSave ? "Criar conta e salvar" : "Criar conta") : authMode === "recuperar" ? "Enviar link de recuperação" : authMode === "nova-senha" ? "Salvar nova senha" : "Entrar"}<ArrowRight size={18} /></button>
        </form>
        <div className="auth-switch-row">
          {authMode === "entrar" && <><button className="text-button" type="button" onClick={() => { setAuthMode("cadastrar"); setProfileError(""); setProfileNotice(""); }}>Ainda não tem conta? Cadastre-se</button><button className="text-button" type="button" onClick={() => { setAuthMode("recuperar"); setProfileError(""); setProfileNotice(""); }}>Esqueci minha senha</button></>}
          {(authMode === "cadastrar" || authMode === "recuperar") && <button className="text-button" type="button" onClick={() => { setAuthMode("entrar"); setProfileError(""); setProfileNotice(""); }}>Já tem conta? Entrar</button>}
        </div>
        <p className="modal-footnote">Seus projetos e relatos são privados: só você e a FLUI veem.</p>
      </div></div>}

      {saveOpen && <div className="modal-layer" role="dialog" aria-modal="true" aria-label="Salvar projeto"><button className="modal-scrim" onClick={() => setSaveOpen(false)} aria-label="Fechar" /><div className="auth-modal name-modal"><div className="modal-top"><span>FLUI / SALVAR PROJETO</span><button className="icon-button" onClick={() => setSaveOpen(false)} aria-label="Fechar"><X size={19} /></button></div>
        <h3>Como esse projeto<br />se chama?</h3>
        <p>Dê um nome que você reconheça depois na pasta de projetos. Sugerimos um pelo escopo — pode trocar.</p>
        <form onSubmit={confirmarSalvar}>
          <label htmlFor="save-title">Nome do projeto<input id="save-title" autoFocus type="text" maxLength={TITULO_PROJETO_MAX} placeholder={tituloSugeridoAtual()} value={profileTitle} onChange={(event) => setProfileTitle(event.target.value)} /></label>
          <button className="primary-button full-button" type="submit" disabled={saveBusy}>{saveBusy ? "Salvando…" : "Salvar projeto"}<Save size={17} /></button>
        </form>
      </div></div>}

      {renameProject && <div className="modal-layer" role="dialog" aria-modal="true" aria-label="Renomear projeto"><button className="modal-scrim" onClick={() => setRenameProject(null)} aria-label="Fechar" /><div className="auth-modal name-modal"><div className="modal-top"><span>FLUI / RENOMEAR</span><button className="icon-button" onClick={() => setRenameProject(null)} aria-label="Fechar"><X size={19} /></button></div>
        <h3>Renomear<br />projeto.</h3>
        <p>O novo nome aparece na lista, no detalhe e na pasta da sua conta.</p>
        <form onSubmit={confirmarRenomear}>
          <label htmlFor="rename-title">Nome do projeto<input id="rename-title" autoFocus type="text" maxLength={TITULO_PROJETO_MAX} value={renameTitle} onChange={(event) => { setRenameTitle(event.target.value); setRenameError(""); }} aria-invalid={renameError ? true : undefined} /></label>
          {renameError && <p className="form-error" role="alert">{renameError}</p>}
          <button className="primary-button full-button" type="submit" disabled={renameBusy}>{renameBusy ? "Salvando…" : "Salvar nome"}<Check size={17} /></button>
        </form>
      </div></div>}

      {detailProject && <div className="modal-layer" role="dialog" aria-modal="true" aria-label="Detalhe do projeto"><button className="modal-scrim" onClick={() => setDetailProject(null)} aria-label="Fechar detalhe" /><div className="detail-modal"><div className="modal-top"><span>PROJETO / {formatDate(detailProject.createdAt)}</span><button className="icon-button" onClick={() => setDetailProject(null)} aria-label="Fechar"><X size={19} /></button></div><h3>{detailProject.title}</h3><p className="detail-subtitle">{detailProject.answers.categoria === "videos-curtos" ? `Vídeos curtos · ${detailProject.answers.quantidadeVideos} × ${detailProject.answers.duracaoSegundos}s` : `YouTube · ${detailProject.answers.duracaoMinutos} minutos`} · estimativa beta</p><div className="detail-columns"><div><span className="kicker">CONFIGURAÇÃO</span><dl className="detail-list">
        {detailProject.answers.categoria === "videos-curtos" ? <>
          <div><dt>Quantidade</dt><dd>{detailProject.answers.quantidadeVideos} vídeos</dd></div>
          <div><dt>Duração média</dt><dd>{detailProject.answers.duracaoSegundos} segundos</dd></div>
          <div><dt>Origem</dt><dd>{origemCurtoLabels[detailProject.answers.origem]}</dd></div>
          <div><dt>Material</dt><dd>{materialLabels[detailProject.answers.material]}</dd></div>
          <div><dt>Gancho</dt><dd>{ganchoLabels[detailProject.answers.gancho]}</dd></div>
          <div><dt>Repetição</dt><dd>{repeticaoLabels[detailProject.answers.repeticao]}</dd></div>
          <div><dt>Legenda</dt><dd>{legendaLabels[detailProject.answers.legenda]}</dd></div>
          <div><dt>B-roll</dt><dd>{brollLabels[detailProject.answers.broll]}</dd></div>
          <div><dt>Motion</dt><dd>{motionLabels[detailProject.answers.motion]}</dd></div>
          <div><dt>Cor</dt><dd>{corLabels[detailProject.answers.cor]}</dd></div>
          <div><dt>Áudio</dt><dd>{audioLabels[detailProject.answers.audio]}</dd></div>
          <div><dt>Revisões</dt><dd>{detailProject.answers.revisoes} por vídeo</dd></div>
          <div><dt>Cliente</dt><dd>{clienteCurtoLabels[detailProject.answers.cliente]}</dd></div>
          <div><dt>Cadência</dt><dd>{cadenciaLabels[detailProject.answers.cadenciaEntrega]}</dd></div>
          <div><dt>Extras</dt><dd>{detailProject.answers.extras.length > 0 ? detailProject.answers.extras.map((extra) => extraCurtoLabels[extra]).join(", ") : "Nenhum"}</dd></div>
        </> : <>
          <div><dt>Duração final</dt><dd>{detailProject.answers.duracaoMinutos} minutos</dd></div>
          <div><dt>Material</dt><dd>{materialLabels[detailProject.answers.material]}</dd></div>
          <div><dt>Volume bruto</dt><dd>{volumeLabels[detailProject.answers.volumeBruto]}</dd></div>
          <div><dt>Roteiro</dt><dd>{roteiroLabels[detailProject.answers.roteiro]}</dd></div>
          <div><dt>B-roll</dt><dd>{brollLabels[detailProject.answers.broll]}</dd></div>
          <div><dt>Motion</dt><dd>{motionLabels[detailProject.answers.motion]}</dd></div>
          <div><dt>Cor</dt><dd>{corLabels[detailProject.answers.cor]}</dd></div>
          <div><dt>Áudio</dt><dd>{audioLabels[detailProject.answers.audio]}</dd></div>
          <div><dt>Revisões</dt><dd>{detailProject.answers.revisoes}</dd></div>
          <div><dt>Cliente</dt><dd>{clienteLabels[detailProject.answers.cliente]}</dd></div>
          <div><dt>Extras</dt><dd>{detailProject.answers.extras.length > 0 ? detailProject.answers.extras.map((extra) => extraLabels[extra]).join(", ") : "Nenhum"}</dd></div>
        </>}
        <div><dt>Prazo</dt><dd>{detailProject.answers.prazoDias ? `${detailProject.answers.prazoDias} dias corridos (informado)` : prazoSugeridoDetalhe ? `${prazoSugeridoDetalhe.dias} dias corridos (sugerido pela FLUI)` : "Não sei / sem prazo definido"}</dd></div>
            </dl></div><div><span className="kicker">RESULTADO</span><div className="detail-result">
        <span>Economia <strong>{formatCurrency(detailProject.result.precos.economia)}</strong></span>
        <span>Equilíbrio · referência <strong>{formatCurrency(detailProject.result.precos.equilibrio)}</strong></span>
        <span>Experiência <strong>{formatCurrency(detailProject.result.precos.experiencia)}</strong></span>
        {detailProject.result.precosPorVideo && (detailProject.result.quantidadeVideos ?? 1) > 1 && <small>Equilíbrio médio: {formatCurrency(detailProject.result.precosPorVideo.equilibrio)} por vídeo.</small>}<small>≈ {formatHours(detailProject.result.horas.central)} de trabalho (entre {formatHours(detailProject.result.horas.min)} e {formatHours(detailProject.result.horas.max)}) · confiança {confiancaLabels[detailProject.result.confianca.nivel].toLowerCase()} · {detailProject.result.modeloVersao}</small>
        {detailProject.result.dificuldade && <small>Dificuldade {dificuldadeLabels[detailProject.result.dificuldade.nivel].toLowerCase()} ({detailProject.result.dificuldade.indice}/100){detailProject.result.dificuldade.adicionalPercentual >= 0.01 ? `, prêmio de risco +${Math.round(detailProject.result.dificuldade.adicionalPercentual * 100)}%` : ""}.</small>}
        {detailProject.result.cargaHoraria && <small>Carga de ≈ {formatHours(detailProject.result.cargaHoraria.horasPorDia)}/dia no prazo {detailProject.result.cargaHoraria.origemPrazo} de {detailProject.result.cargaHoraria.prazoDias} dia(s) — {cargaLabels[detailProject.result.cargaHoraria.nivel].toLowerCase()}.</small>}
        {detailProject.result.ajusteCliente.multiplicador !== 1 && <small>Inclui ajuste de cliente: {detailProject.result.ajusteCliente.rotulo}.</small>}
        {detailProject.result.urgencia && detailProject.result.urgencia.adicionalPercentual > 0 && <small>Inclui adicional de urgência de +{Math.round(detailProject.result.urgencia.adicionalPercentual * 100)}%.</small>}{!detailProject.answers.prazoDias && prazoSugeridoDetalhe && <small>Prazo sugerido pela FLUI, sem adicional de urgência.</small>}
      </div></div></div><div className="detail-actions"><button className="line-button" onClick={() => abrirRenomear(detailProject)}><Pencil size={16} />Renomear</button><button className="line-button" onClick={() => openSavedResult(detailProject)}><RefreshCw size={16} />Ver resultado</button><button className="danger-button" onClick={() => void deleteProject(detailProject.id)}><Trash2 size={16} />Excluir</button></div></div></div>}
    </main>
  );
}
