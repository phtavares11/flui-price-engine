// FLUI — Editorial de Precisão: página principal.
// Hero assimétrico, wizard de etapas agrupadas, resultado editorial e dashboard local.
// Motor v2 (client/src/lib/pricing): só YouTube longform nesta fase.

import { useEffect, useMemo, useState } from "react";
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  CircleHelp,
  CircleUserRound,
  Clock3,
  FilePlus2,
  Info,
  LogOut,
  Mail,
  Menu,
  Pencil,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  X,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { Link } from "wouter";
import { AVISO_SEM_SUPABASE, supabase, supabaseConfigurado } from "@/lib/supabase";
import {
  apagarMeusDados,
  entrarWaitlist,
  enviarRelato,
  excluirProjeto,
  garantirProfile,
  isValidEmail,
  listarProjetos,
  listarRelatos,
  mensagemErroAuth,
  migrarProjetosLocais,
  salvarProjeto,
  validarCadastro,
  validarWaitlist,
  type Papel,
  type SavedProject,
  type SavedReport,
} from "@/lib/flui-data";
import {
  estimarPreco,
  type Audio,
  type Broll,
  type Cliente,
  type Cor,
  type EstimativaInput,
  type EstimativaResult,
  type Extra,
  type Material,
  type Motion,
  type Roteiro,
  type VolumeBruto,
} from "@/lib/pricing";

// 0 = intro, 1–7 = wizard, 8 = processando, 9 = prévia do resultado
type Step = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

type WizardAnswers = {
  duracaoMinutos?: number;
  material?: Material;
  volumeBruto?: VolumeBruto;
  roteiro?: Roteiro;
  broll?: Broll;
  motion?: Motion;
  cor?: Cor;
  audio?: Audio;
  revisoes: 1 | 2 | 3;
  cliente?: Cliente;
  extras: Extra[];
  prazoDias?: number;
};

const HERO_IMAGE = "/images/flui-hero.webp";
const LOGO_IMAGE = "/images/flui-logo.png";

const initialAnswers: WizardAnswers = { revisoes: 2, extras: [] };

const materialLabels: Record<Material, string> = {
  organizado: "Organizado e nomeado",
  parcial: "Parcialmente organizado",
  desorganizado: "Desorganizado",
};
const volumeLabels: Record<VolumeBruto, string> = {
  "ate-3x": "Até 3×",
  "3x-8x": "De 3× a 8×",
  "mais-8x": "Mais de 8×",
  "nao-sei": "Não sei",
};
const roteiroLabels: Record<Roteiro, string> = {
  fechado: "Roteiro fechado",
  topicos: "Tópicos / estrutura",
  "sem-roteiro": "Sem roteiro",
};
const brollLabels: Record<Broll, string> = {
  nenhum: "Não precisa",
  fornecido: "Eu forneço",
  "editor-busca": "O editor busca",
};
const motionLabels: Record<Motion, string> = {
  nenhum: "Nenhum",
  simples: "Simples",
  elaborado: "Elaborado",
};
const corLabels: Record<Cor, string> = {
  nenhuma: "Nenhuma",
  simples: "Correção simples",
  look: "Look elaborado",
};
const audioLabels: Record<Audio, string> = {
  basico: "Básico",
  moderado: "Moderado",
  completo: "Completo",
};
const clienteLabels: Record<Cliente, string> = {
  "criador-comecando": "Criador começando",
  "canal-estabelecido": "Canal estabelecido ou monetizado",
  "empresa-comercial": "Empresa ou uso comercial",
};
const extraLabels: Record<Extra, string> = {
  legendas: "Legendas embutidas",
  thumbnail: "Thumbnail",
  "cortes-verticais": "3 cortes verticais",
};
const confiancaLabels: Record<EstimativaResult["confianca"]["nivel"], string> = {
  alta: "Alta",
  media: "Média",
  baixa: "Baixa",
};

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  }).format(value);

const formatHours = (value: number) =>
  `${value.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}h`;

const formatDate = (value: string) =>
  new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", year: "numeric" })
    .format(new Date(value))
    .replace(" de ", " ");

// Projetos salvos pelo motor antigo têm outro formato: descartar sem quebrar a tela.
function isSavedProject(value: unknown): value is SavedProject {
  if (typeof value !== "object" || value === null) return false;
  const project = value as Partial<SavedProject>;
  const answers = project.answers as Partial<EstimativaInput> | undefined;
  const result = project.result as Partial<EstimativaResult> | undefined;
  return (
    typeof project.id === "string" &&
    typeof project.title === "string" &&
    typeof project.createdAt === "string" &&
    answers?.categoria === "youtube-longform" &&
    typeof answers.duracaoMinutos === "number" &&
    typeof result?.precos?.equilibrio === "number" &&
    typeof result?.horas?.central === "number" &&
    Array.isArray(result?.etapas)
  );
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
  onSelect: (value: T) => void;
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
            onClick={() => onSelect(option.value)}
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

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [step, setStep] = useState<Step>(0);
  const [answers, setAnswers] = useState<WizardAnswers>(initialAnswers);
  const [result, setResult] = useState<EstimativaResult | null>(null);
  const [lastInput, setLastInput] = useState<EstimativaInput | null>(null);
  const [howItWorksOpen, setHowItWorksOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportSent, setReportSent] = useState(false);
  const [waitlistRole, setWaitlistRole] = useState<"contratante" | "prestador">("contratante");
  const [waitlistEmail, setWaitlistEmail] = useState("");
  const [waitlistSent, setWaitlistSent] = useState(false);
  const [waitlistError, setWaitlistError] = useState("");
  const [waitlistCount, setWaitlistCount] = useState(0);
  const [profileOpen, setProfileOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"entrar" | "cadastrar" | "recuperar" | "nova-senha">("entrar");
  const [profileName, setProfileName] = useState("");
  const [profileEmail, setProfileEmail] = useState("");
  const [profilePassword, setProfilePassword] = useState("");
  const [profileRole, setProfileRole] = useState<Papel>("contratante");
  const [profileConsent, setProfileConsent] = useState(false);
  const [profileTitle, setProfileTitle] = useState("Meu projeto");
  const [profileError, setProfileError] = useState("");
  const [profileNotice, setProfileNotice] = useState("");
  const [profileBusy, setProfileBusy] = useState(false);
  const [authUser, setAuthUser] = useState<{ id: string; email: string } | null>(null);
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

  // Sessão real (Supabase Auth). Sem configuração, a calculadora segue livre
  // e as áreas de conta mostram o aviso honesto.
  useEffect(() => {
    if (!supabase) return;
    let cancelled = false;
    supabase.auth.getSession().then(({ data }) => {
      if (cancelled) return;
      const user = data.session?.user;
      setAuthUser(user ? { id: user.id, email: user.email ?? "" } : null);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      const user = session?.user;
      setAuthUser(user ? { id: user.id, email: user.email ?? "" } : null);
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
      .then(({ data }) => {
        if (!cancelled && typeof data === "number") setWaitlistCount(data);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const progress = useMemo(() => {
    if (step === 0) return 0;
    if (step >= 8) return 100;
    return Math.round((step / 7) * 100);
  }, [step]);

  const scrollTo = (id: string) => {
    setMenuOpen(false);
    window.setTimeout(
      () => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }),
      20,
    );
  };

  const beginCalculator = () => {
    setStep(0);
    scrollTo("calculadora");
  };

  const resetCalculator = () => {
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

  const choose = <K extends keyof WizardAnswers>(key: K, value: WizardAnswers[K]) => {
    setAnswers((current) => ({ ...current, [key]: value }));
    setStepError("");
  };

  const toggleExtra = (extra: Extra) => {
    setAnswers((current) => ({
      ...current,
      extras: current.extras.includes(extra)
        ? current.extras.filter((item) => item !== extra)
        : [...current.extras, extra],
    }));
    setStepError("");
  };

  const validateStep = (): string => {
    switch (step) {
      case 1:
        if (!answers.duracaoMinutos || answers.duracaoMinutos < 1 || answers.duracaoMinutos > 240)
          return "Informe uma duração entre 1 e 240 minutos.";
        return "";
      case 2:
        if (!answers.material) return "Conte como está o material bruto para continuar.";
        if (!answers.volumeBruto) return "Informe quanto material bruto existe (pode ser “não sei”).";
        return "";
      case 3:
        if (!answers.roteiro) return "Informe se o vídeo tem roteiro para continuar.";
        if (!answers.broll) return "Informe como fica o b-roll para continuar.";
        return "";
      case 4:
        if (!answers.motion) return "Informe o nível de motion graphics para continuar.";
        if (!answers.cor) return "Informe o tratamento de cor para continuar.";
        return "";
      case 5:
        if (!answers.audio) return "Informe o tratamento de áudio para continuar.";
        return "";
      case 6:
        if (!answers.cliente) return "Informe para quem é o vídeo para continuar.";
        return "";
      case 7:
        if (answers.prazoDias !== undefined && answers.prazoDias < 1)
          return "Informe um prazo de pelo menos 1 dia ou pule esta etapa.";
        return "";
      default:
        return "";
    }
  };

  const buildInput = (prazoDias: number | null): EstimativaInput | null => {
    const { duracaoMinutos, material, volumeBruto, roteiro, broll, motion, cor, audio, cliente } =
      answers;
    if (
      !duracaoMinutos ||
      !material ||
      !volumeBruto ||
      !roteiro ||
      !broll ||
      !motion ||
      !cor ||
      !audio ||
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
      audio,
      cor,
      revisoes: answers.revisoes,
      cliente,
      prazoDias,
      extras: answers.extras,
    };
  };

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
        () => document.getElementById("resultado")?.scrollIntoView({ behavior: "smooth", block: "start" }),
        80,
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
    if (step === 7) {
      finishCalculation(answers.prazoDias ?? null);
      return;
    }
    setStep((current) => (current + 1) as Step);
  };

  const previousStep = () => {
    setStepError("");
    if (step > 1 && step <= 7) setStep((current) => (current - 1) as Step);
    else if (step === 1) setStep(0);
  };

  const skipDeadline = () => {
    setAnswers((current) => ({ ...current, prazoDias: undefined }));
    setStepError("");
    finishCalculation(null);
  };

  const saveProject = async (title = "Meu projeto") => {
    if (!result || !lastInput || !authUser) return;
    try {
      const saved = await salvarProjeto(authUser.id, title, lastInput, result);
      setProjects((current) => [saved, ...current]);
      setPendingSave(false);
      toast.success("Estimativa salva na sua conta. Você a encontra em qualquer dispositivo.");
    } catch {
      toast.error("Não foi possível salvar agora. Tente novamente em instantes.");
    }
  };

  const openSave = () => {
    if (!result) return;
    if (!supabaseConfigurado) {
      toast(AVISO_SEM_SUPABASE);
      return;
    }
    if (authUser) void saveProject(profileTitle);
    else {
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
        setProfileOpen(false);
        toast.success("Senha atualizada. Você já está na sua conta.");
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
        const { data, error } = await supabase.auth.signUp({
          email: profileEmail.trim().toLowerCase(),
          password: profilePassword,
          options: {
            emailRedirectTo: window.location.origin,
            data: {
              nome: profileName.trim(),
              papel: profileRole,
              consentimento_em: consentimentoEm,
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
          setProfileOpen(false);
          toast.success("Conta criada. Bem-vindo à FLUI.");
          if (pendingSave) window.setTimeout(() => void saveProject(profileTitle), 50);
          if (pendingReport) {
            setPendingReport(false);
            setReportOpen(true);
            toast("Agora é só enviar seu relato — ele fica privado, só você e a FLUI veem.");
          }
        } else {
          setProfileNotice(
            "Conta criada. Enviamos um e-mail de confirmação — clique no link e depois entre aqui. Se não chegar em alguns minutos, olhe a caixa de spam.",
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
      setProfileOpen(false);
      toast.success("Você entrou na sua conta FLUI.");
      if (pendingSave && data.user) window.setTimeout(() => void saveProject(profileTitle), 50);
      if (pendingReport) {
        setPendingReport(false);
        setReportOpen(true);
        toast("Agora é só enviar seu relato — ele fica privado, só você e a FLUI veem.");
      }
    } catch (error) {
      setProfileError(mensagemErroAuth(error as { message?: string }));
    } finally {
      setProfileBusy(false);
    }
  };

  const logout = async () => {
    await supabase?.auth.signOut();
    setProjects([]);
    setReports([]);
    setDeleteConfirm(false);
    toast("Você saiu da sua conta. Seus projetos continuam salvos nela.");
  };

  const handleDeleteData = async () => {
    if (!authUser) return;
    if (!deleteConfirm) {
      setDeleteConfirm(true);
      return;
    }
    try {
      await apagarMeusDados(authUser.id);
      setProjects([]);
      setReports([]);
      setDeleteConfirm(false);
      toast.success(
        "Seus projetos, relatos e perfil foram apagados e a sessão foi encerrada.",
      );
    } catch {
      toast.error("Não foi possível apagar agora. Tente novamente em instantes.");
    }
  };

  const handleWaitlistSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const erro = validarWaitlist({ email: waitlistEmail, consentimento: waitlistConsent });
    if (erro) {
      setWaitlistError(erro);
      return;
    }
    if (!supabaseConfigurado) {
      setWaitlistError(AVISO_SEM_SUPABASE);
      return;
    }
    setWaitlistError("");
    setWaitlistBusy(true);
    try {
      const resultado = await entrarWaitlist(waitlistEmail, waitlistRole);
      if (resultado === "ok") setWaitlistCount((current) => current + 1);
      setWaitlistSent(true);
      if (resultado === "duplicado")
        toast("Esse e-mail já estava na lista — você continua nela.");
    } catch {
      setWaitlistError("Não foi possível concluir o cadastro. Tente novamente em instantes.");
    } finally {
      setWaitlistBusy(false);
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
    setAnswers({
      duracaoMinutos: project.answers.duracaoMinutos,
      material: project.answers.material,
      volumeBruto: project.answers.volumeBruto,
      roteiro: project.answers.roteiro,
      broll: project.answers.broll,
      motion: project.answers.motion,
      cor: project.answers.cor,
      audio: project.answers.audio,
      revisoes: project.answers.revisoes,
      cliente: project.answers.cliente,
      extras: project.answers.extras,
      prazoDias: project.answers.prazoDias ?? undefined,
    });
    setLastInput(project.answers);
    setResult(project.result);
    setReportSent(false);
    setReportOpen(false);
    setStep(9);
    setDetailProject(null);
    window.setTimeout(
      () => document.getElementById("resultado")?.scrollIntoView({ behavior: "smooth", block: "start" }),
      30,
    );
  };

  return (
    <main className="flui-page">
      <header className="site-header">
        <button className="brand-lockup" onClick={() => scrollTo("top")} aria-label="Voltar ao início">
          <span className="brand-symbol"><img src={LOGO_IMAGE} alt="" /></span>
        </button>
        <div className="header-meta"><span className="header-rule" /><span>PRICE ENGINE · MVP</span></div>
        <button className="menu-trigger" onClick={() => setMenuOpen(true)} aria-label="Abrir menu"><Menu size={21} strokeWidth={1.8} /></button>
      </header>

      {menuOpen && (
        <div className="menu-layer" role="dialog" aria-modal="true" aria-label="Menu principal">
          <button className="menu-scrim" aria-label="Fechar menu" onClick={() => setMenuOpen(false)} />
          <aside className="menu-panel">
            <div className="menu-panel-top"><span>FLUI / MENU</span><button className="icon-button" onClick={() => setMenuOpen(false)} aria-label="Fechar menu"><X size={20} /></button></div>
            <nav className="menu-nav">
              <button onClick={() => scrollTo("top")}><span>01</span>Início<ArrowUpRight size={18} /></button>
              <button onClick={() => scrollTo("calculadora")}><span>02</span>Calculadora<ArrowUpRight size={18} /></button>
              <button onClick={() => scrollTo("waitlist")}><span>03</span>Lista de espera<ArrowUpRight size={18} /></button>
              <button onClick={() => scrollTo("projetos")}><span>04</span>Minha conta<ArrowUpRight size={18} /></button>
            </nav>
            <div className="menu-account">
              {authUser ? (
                <><div className="account-line"><CircleUserRound size={19} /><div><span>Sua conta FLUI</span><strong>{userEmail}</strong></div></div><div className="account-actions"><button className="small-blue-button" onClick={() => scrollTo("projetos")}>Minha conta</button><button className="text-button" onClick={() => void logout()}><LogOut size={16} />Sair</button></div></>
              ) : (
                <><p>Calcule sem conta. Entre para salvar projetos, ver de qualquer dispositivo e relatar preços reais.</p><div className="account-actions"><button className="small-blue-button" onClick={() => openProfile("cadastrar")}>Criar conta</button><button className="text-button" onClick={() => openProfile("entrar")}>Entrar</button></div></>
              )}
            </div>
          </aside>
        </div>
      )}

      <section id="top" className="hero-section">
        <div className="hero-copy">
          <p className="eyebrow"><span className="eyebrow-dot" />FLUI PRICE ENGINE / MVP</p>
          <h1>DESCUBRA O<br /><em>VALOR</em> DO SEU<br />PROJETO.</h1>
          <p className="hero-deck">Uma estimativa inteligente para contratar edição de vídeo com mais clareza, antes de publicar na FLUI — começando por vídeos de YouTube.</p>
          <div className="hero-signals">
            <span><Sparkles size={16} strokeWidth={1.7} />Estimativa beta transparente</span>
            <span><Clock3 size={16} strokeWidth={1.7} />Resultado em tempo real</span>
          </div>
          <button className="primary-button hero-button" onClick={beginCalculator}>Calcular faixa <ArrowDownRight size={18} /></button>
        </div>
        <div className="hero-visual" aria-hidden="true">
          <img src={HERO_IMAGE} alt="" />
          <div className="hero-visual-caption"><span>01 / 05</span><span>ESTIMATIVA<br />ORIENTATIVA</span></div>
        </div>
        <div className="hero-index">01<span>/</span>05</div>
        <div className="scroll-note"><span className="scroll-line" />Role para explorar</div>
      </section>

      <section className="manifesto-section section-pad">
        <div className="section-index"><span>02</span><span>POR QUE FLUI</span></div>
        <div className="manifesto-grid">
          <div><p className="kicker">NÃO É SÓ SOBRE DURAÇÃO.</p><h2>O tamanho de um projeto aparece nos detalhes.</h2></div>
          <div className="manifesto-side"><p>Quanto custa um vídeo não depende apenas de quantos minutos ele terá. A FLUI transforma características do trabalho em uma leitura simples de esforço — sem fórmulas genéricas de hora × minuto. Nesta primeira fase, começando por vídeos de YouTube.</p><button className="line-button" onClick={beginCalculator}>Entender meu projeto <ArrowRight size={17} /></button></div>
        </div>
        <div className="process-strip"><div className="process-item"><span>01</span><strong>7 etapas</strong><small>sobre o projeto</small></div><div className="process-connector" /><div className="process-item"><span>02</span><strong>Esforço</strong><small>horas por etapa</small></div><div className="process-connector" /><div className="process-item process-accent"><span>03</span><strong>Faixa de preço</strong><small>orientativa e clara</small></div></div>
      </section>

      <section id="calculadora" className="calculator-section section-pad">
        <div className="section-index"><span>03</span><span>CALCULADORA</span></div>
        <div className="calculator-heading"><div><p className="kicker">UMA DECISÃO POR VEZ</p><h2>Vamos dimensionar<br />o seu projeto.</h2></div><p className="calculator-note">A resposta fica guardada enquanto você avança. Você pode voltar e ajustar qualquer etapa.</p></div>

        <div className="wizard-shell">
          <div className="wizard-rail">
            <div className="wizard-rail-top"><span>FLUI / ENGINE</span><span>{step >= 9 ? "RESULTADO" : step === 8 ? "PROCESSANDO" : step === 0 ? "INTRO" : `${step.toString().padStart(2, "0")} / 07`}</span></div>
            <div className="progress-rail-body"><div className="progress-track"><div className="progress-fill" style={{ transform: `scaleX(${progress / 100})` }} /></div><div className="progress-steps">{[1, 2, 3, 4, 5, 6, 7].map((item) => <span key={item} className={step >= item ? "active" : ""}>{item.toString().padStart(2, "0")}</span>)}</div></div>
            <div className="wizard-rail-bottom"><span>ESTIMATIVA BETA</span><span>01 — 07</span></div>
          </div>

          <div className="wizard-content">
            {step === 0 && <div className="wizard-intro step-enter"><p className="eyebrow">COMECE POR AQUI</p><h3>NÃO SABE QUANTO<br /><em>COBRAR</em> OU PAGAR<br />POR UM VÍDEO?</h3><p>Responda 7 etapas rápidas sobre o escopo — começando por vídeos de YouTube — e veja uma faixa de preço orientativa, baseada em horas de trabalho por etapa, não em fórmulas genéricas.</p><button className="primary-button" onClick={() => setStep(1)}>Começar <ArrowRight size={18} /></button><div className="intro-footnote"><Zap size={15} /> Sem login. Leva menos de 2 minutos.</div><button className="help-link" onClick={() => setHowItWorksOpen(true)}><CircleHelp size={16} />Como a estimativa funciona</button></div>}

            {step >= 1 && step <= 7 && <div className="wizard-question step-enter" key={step}>
              <div className="question-top"><p className="eyebrow">ETAPA {step} / 07</p><button className="back-link" onClick={previousStep}><ArrowLeft size={15} />Voltar</button></div>

              {step === 1 && <><h3>QUANTO TEMPO VAI DURAR<br />O VÍDEO PRONTO?</h3><p className="question-help">Considere o vídeo final publicado no YouTube, não a quantidade de material bruto.</p><div className="duration-chips">{[{ label: "Vídeo curto", sub: "até 5 min", value: 5 }, { label: "Vídeo padrão", sub: "5–10 min", value: 8 }, { label: "Vídeo de canal", sub: "10–15 min", value: 12 }, { label: "Vídeo longo", sub: "15–25 min", value: 20 }, { label: "Vídeo extenso", sub: "25 min+", value: 30 }].map((item) => <button key={item.value} className={answers.duracaoMinutos === item.value ? "duration-chip selected" : "duration-chip"} onClick={() => choose("duracaoMinutos", item.value)}><strong>{item.label}</strong><small>{item.sub}</small><span>{item.value}<i>min</i></span></button>)}</div><label className="exact-duration"><span>Ou digite a duração exata:</span><div><input type="number" min="1" max="240" value={answers.duracaoMinutos ?? ""} onChange={(event) => choose("duracaoMinutos", event.target.value ? Number(event.target.value) : undefined)} aria-label="Duração exata em minutos" /><span>minutos</span></div></label></>}

              {step === 2 && <><h3>COMO ESTÁ<br />O MATERIAL?</h3><p className="question-help">O ponto de partida muda o esforço de organização e seleção.</p>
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

              {step === 3 && <><h3>ROTEIRO<br />E B-ROLL</h3><p className="question-help">Quem constrói a narrativa e quem busca as imagens de apoio.</p>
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

              {step === 4 && <><h3>MOTION<br />E COR</h3><p className="question-help">Elementos animados e o acabamento visual do vídeo.</p>
                <ChoiceGroup subtitle="Motion graphics e animações?" selected={answers.motion} onSelect={(value) => choose("motion", value)} options={[
                  { value: "nenhum", label: motionLabels.nenhum, detail: "Só cortes e transições simples." },
                  { value: "simples", label: motionLabels.simples, detail: "Títulos, lower thirds e zooms." },
                  { value: "elaborado", label: motionLabels.elaborado, detail: "Animações, gráficos e mapas customizados." },
                ]} />
                <ChoiceGroup subtitle="Correção de cor?" selected={answers.cor} onSelect={(value) => choose("cor", value)} options={[
                  { value: "nenhuma", label: corLabels.nenhuma, detail: "Só o ajuste mínimo para não entregar cru." },
                  { value: "simples", label: corLabels.simples, detail: "Equilibrar exposição e cor entre as cenas." },
                  { value: "look", label: corLabels.look, detail: "Identidade visual de cor elaborada." },
                ]} /></>}

              {step === 5 && <><h3>ÁUDIO<br />E REVISÕES</h3><p className="question-help">O acabamento sonoro e quantas rodadas de ajuste estão inclusas.</p>
                <ChoiceGroup subtitle="Tratamento de áudio?" selected={answers.audio} onSelect={(value) => choose("audio", value)} options={[
                  { value: "basico", label: audioLabels.basico, detail: "Limpeza e volume da voz, sem trilha elaborada." },
                  { value: "moderado", label: audioLabels.moderado, detail: "Trilha e efeitos sonoros encaixados e ajustados." },
                  { value: "completo", label: audioLabels.completo, detail: "Design sonoro e mixagem do zero." },
                ]} />
                <div className="question-group">
                  <p className="question-subtitle">Quantas rodadas de revisão inclusas?</p>
                  <div className="duration-chips duration-chips-revisoes">{([1, 2, 3] as const).map((value) => <button key={value} type="button" className={answers.revisoes === value ? "duration-chip selected" : "duration-chip"} onClick={() => choose("revisoes", value)} aria-pressed={answers.revisoes === value}><strong>{value} {value === 1 ? "rodada" : "rodadas"}</strong><small>{value === 2 ? "padrão de mercado" : value === 1 ? "escopo fechado" : "mais margem de ajuste"}</small><span>{value}<i>×</i></span></button>)}</div>
                </div></>}

              {step === 6 && <><h3>PARA QUEM<br />É O VÍDEO?</h3><p className="question-help">O uso do vídeo ajusta a referência — com teto, sem multiplicador abusivo.</p>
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

              {step === 7 && <><h3>EM QUANTOS DIAS<br />ESSE VÍDEO PRECISA<br />FICAR PRONTO?</h3><p className="question-help">Opcional — pule se ainda não souber. Um prazo curto pode incluir um adicional de urgência, sempre nomeado no resultado.</p><label className="deadline-input"><span>Prazo solicitado</span><div><input type="number" min="1" placeholder="—" value={answers.prazoDias ?? ""} onChange={(event) => choose("prazoDias", event.target.value ? Number(event.target.value) : undefined)} aria-label="Prazo solicitado em dias" /><span>dias</span></div></label><div className="question-actions"><button className="primary-button" onClick={nextStep}>Ver estimativa <ArrowRight size={18} /></button><button className="skip-button" onClick={skipDeadline}>Pular esta etapa <ChevronDown size={16} /></button></div></>}

              {stepError && <p className="form-error" role="alert">{stepError}</p>}
              {step !== 7 && <div className="question-actions compact"><button className="primary-button" onClick={nextStep}>Continuar <ArrowRight size={18} /></button></div>}
            </div>}

            {step === 8 && <div className="processing-state step-enter"><div className="processing-orbit"><span /><span /><span /></div><p className="eyebrow">FLUI / ENGINE</p><h3>ANALISANDO<br />O PROJETO<span>...</span></h3><p>Estimando as horas de cada etapa para dimensionar o esforço necessário.</p></div>}

            {step === 9 && result && <div className="result-preview step-enter"><div className="result-preview-kicker"><span>RESULTADO PRONTO · ESTIMATIVA BETA</span><span>07 / 07</span></div><h3>O VALOR DO<br /><em>SEU PROJETO.</em></h3><div className="result-mini"><span>EQUILÍBRIO · PREÇO DE REFERÊNCIA</span><strong>{formatCurrency(result.precos.equilibrio)}</strong></div><div className="result-mini-range"><span>ECONOMIA <b>{formatCurrency(result.precos.economia)}</b></span><span>EXPERIÊNCIA <b>{formatCurrency(result.precos.experiencia)}</b></span><span>HORAS ESTIMADAS <b>≈ {formatHours(result.horas.central)}</b></span></div><button className="primary-button" onClick={() => document.getElementById("resultado")?.scrollIntoView({ behavior: "smooth", block: "start" })}>Ver resultado completo <ArrowDownRight size={18} /></button><button className="line-button" onClick={resetCalculator}><FilePlus2 size={16} />Calcular outro projeto</button></div>}
          </div>
        </div>
      </section>

      {step === 9 && result && <section id="resultado" className="result-section section-pad">
        <div className="section-index"><span>04</span><span>RESULTADO</span></div>
        <div className="result-header"><div><p className="kicker">UMA LEITURA DO SEU ESCOPO</p><h2>O valor do<br /><em>seu projeto.</em></h2><p className="beta-badge">Estimativa beta · {result.modeloVersao}</p></div><div className="result-header-actions"><button className="line-button" onClick={() => { setStep(1); window.setTimeout(() => document.getElementById("calculadora")?.scrollIntoView({ behavior: "smooth" }), 30); }}><Pencil size={16} />Ajustar respostas</button><button className="line-button" onClick={resetCalculator}><FilePlus2 size={16} />Calcular novo projeto</button><button className="primary-button" onClick={openSave}><Save size={17} />Salvar projeto</button></div></div>
        <div className="result-board">
          <div className="result-typical"><span className="result-label">EQUILÍBRIO · PREÇO DE REFERÊNCIA</span><strong>{formatCurrency(result.precos.equilibrio)}</strong><p>≈ {formatHours(result.horas.central)} de trabalho (estimamos entre {formatHours(result.horas.min)} e {formatHours(result.horas.max)}), a {formatCurrency(result.taxaAplicada.equilibrio)}/h de um editor intermediário. É a referência para negociar com clareza — não um preço fixo.</p></div>
          <div className="result-range">
            <div><span>ECONOMIA</span><strong>{formatCurrency(result.precos.economia)}</strong><small>Editor iniciante, portfólio em construção · {formatCurrency(result.taxaAplicada.economia)}/h</small></div>
            <div className="range-recommended"><span>EQUILÍBRIO · REFERÊNCIA</span><strong>{formatCurrency(result.precos.equilibrio)}</strong><small>Editor intermediário, experiência comprovada · {formatCurrency(result.taxaAplicada.equilibrio)}/h</small></div>
            <div><span>EXPERIÊNCIA</span><strong>{formatCurrency(result.precos.experiencia)}</strong><small>Editor experiente ou especialista · {formatCurrency(result.taxaAplicada.experiencia)}/h</small></div>
          </div>
        </div>

        {result.ajusteCliente.multiplicador !== 1 && <p className="urgency-note"><Info size={15} />Ajuste de cliente incluído: {result.ajusteCliente.rotulo}.</p>}
        {result.urgencia && result.urgencia.adicionalPercentual > 0 && <p className="urgency-note"><Zap size={15} />Adicional de urgência incluído: +{Math.round(result.urgencia.adicionalPercentual * 100)}% pelo prazo de {result.urgencia.prazoPedidoDias} {result.urgencia.prazoPedidoDias === 1 ? "dia" : "dias"} (prazo confortável: {result.urgencia.prazoConfortavelDias} dias).</p>}
        {result.urgencia && result.urgencia.adicionalPercentual === 0 && <p className="urgency-note"><Clock3 size={15} />Prazo de {result.urgencia.prazoPedidoDias} dias é confortável para esse escopo — sem adicional de urgência.</p>}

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
                <dt>Total estimado<small>faixa de {formatHours(result.horas.min)} a {formatHours(result.horas.max)}</small></dt>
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

        <div className="result-cta"><div><p className="kicker">PRÓXIMO MOVIMENTO</p><h3>Quer transformar<br />essa estimativa em um projeto?</h3><p>Entre na lista de espera e seja avisado quando a FLUI abrir para contratar nessa faixa.</p></div><button className="primary-button" onClick={() => scrollTo("waitlist")}>Entrar na lista de espera <ArrowUpRight size={18} /></button></div>
        <div className="feedback-block"><div><p className="kicker">CONTRIBUA COM A CALIBRAÇÃO</p><h3>Você já executou<br />um projeto parecido?</h3><p>Relate quanto foi cobrado ou pago. O relato é privado — só você e a FLUI veem — e ajuda a calibrar a estimativa beta com projetos reais.</p></div>{reportSent ? <div className="feedback-success"><Check size={20} /><strong>Relato enviado para a FLUI.</strong><span>Obrigado por ajudar a deixar o mercado mais claro.</span></div> : <button className="line-button" onClick={() => setReportOpen((current) => !current)}>Relatar projeto <ArrowRight size={17} /></button>}</div>
        {reportOpen && !reportSent && <form className="feedback-form" onSubmit={handleReportSubmit}><label>Valor cobrado/pago<input required type="number" min="1" placeholder="R$" value={reportPrice} onChange={(event) => setReportPrice(event.target.value)} /></label><label>Observação <span className="optional">opcional</span><textarea rows={2} placeholder="O que mais influenciou esse projeto?" value={reportComment} onChange={(event) => setReportComment(event.target.value)} /></label><button className="small-blue-button" type="submit" disabled={reportBusy}>{reportBusy ? "Enviando…" : authUser ? "Enviar relato privado" : "Entrar e enviar relato"} <ArrowRight size={16} /></button></form>}
      </section>}

      <section id="waitlist" className="waitlist-section section-pad">
        <div className="section-index section-index-light"><span>05</span><span>LISTA DE ESPERA</span></div>
        <div className="waitlist-layout"><div className="waitlist-copy"><p className="kicker">A PRÓXIMA FLUI</p><h2>Lista de espera<br /><em>da FLUI.</em></h2><p className="waitlist-lede">Em breve, o marketplace completo. Match entre quem contrata e quem entrega, com preço transparente desde o primeiro contato.</p><div className="waitlist-count"><strong>{waitlistCount.toString().padStart(2, "0")}</strong><span>NA LISTA</span></div><div className="waitlist-progress"><div className="waitlist-progress-fill" style={{ width: `${Math.min(100, Math.max(3, (waitlistCount / 1000) * 100))}%` }} /><div className="waitlist-milestones"><span><i className="yellow-dot" />100 <small>Confirmamos que existe demanda</small></span><span><i className="green-dot" />500 <small>FLUI abre em beta para esse grupo</small></span><span><i className="blue-dot" />1000 <small>Lançamento completo</small></span></div></div></div><div className="waitlist-card"><div className="waitlist-card-top"><span>ENTRAR NA LISTA</span><span>FLUI / 2026</span></div><h3>De que lado<br />você está?</h3><div className="role-toggle"><button className={waitlistRole === "contratante" ? "active" : ""} onClick={() => setWaitlistRole("contratante")} type="button">Contratante</button><button className={waitlistRole === "prestador" ? "active" : ""} onClick={() => setWaitlistRole("prestador")} type="button">Prestador</button></div>{waitlistSent ? <div className="waitlist-success"><Check size={24} /><strong>Você está na lista.</strong><span>Quando a próxima etapa abrir, avisaremos por e-mail.</span></div> : <form onSubmit={handleWaitlistSubmit}><label htmlFor="waitlist-email">Seu melhor e-mail</label><div className="email-field"><Mail size={17} /><input id="waitlist-email" type="email" placeholder="seu@email.com" value={waitlistEmail} onChange={(event) => setWaitlistEmail(event.target.value)} /></div><label className="waitlist-consent"><input type="checkbox" checked={waitlistConsent} onChange={(event) => setWaitlistConsent(event.target.checked)} /><span>Aceito que a FLUI guarde meu e-mail para avisar sobre o lançamento, conforme a <Link href="/privacidade">Política de Privacidade</Link>.</span></label>{waitlistError && <p className="form-error">{waitlistError}</p>}<button className="primary-button full-button" type="submit" disabled={waitlistBusy}>{waitlistBusy ? "Entrando…" : "Entrar"} <ArrowRight size={18} /></button></form>}<p className="card-footnote"><span className="yellow-dot" />Sem spam. Só notícias sobre a próxima FLUI.</p></div></div>
      </section>

      <section id="projetos" className="projects-section section-pad">
        <div className="section-index"><span>06</span><span>MINHA CONTA</span></div>
        <div className="projects-header"><div><p className="kicker">SEU ARQUIVO DE ESTIMATIVAS</p><h2>Projetos<br /><em>feitos.</em></h2></div><div className="projects-header-right">{authUser ? <><div className="project-count"><strong>{projects.length.toString().padStart(2, "0")}</strong><span>projetos<br />calculados</span></div><button className="primary-button" onClick={resetCalculator}><FilePlus2 size={17} />Novo projeto</button></> : <><button className="line-button" onClick={() => openProfile("entrar")}><CircleUserRound size={17} />Entrar</button><button className="primary-button" onClick={() => openProfile("cadastrar")}>Criar conta</button></>}</div></div>
        {!supabaseConfigurado && <div className="transparency-note"><Info size={18} /><p>{AVISO_SEM_SUPABASE}</p></div>}
        {authUser && projects.length > 0 ? <div className="projects-grid">{projects.map((project, index) => <article className="project-card" key={project.id}><div className="project-card-top"><span>{(index + 1).toString().padStart(2, "0")}</span><span>{formatDate(project.createdAt)}</span></div><h3>{project.title}</h3><p className="project-duration">{project.answers.duracaoMinutos} MIN · YOUTUBE · ≈ {formatHours(project.result.horas.central)}</p><dl><div><dt>Material</dt><dd>{materialLabels[project.answers.material]}</dd></div><div><dt>Roteiro</dt><dd>{roteiroLabels[project.answers.roteiro]}</dd></div><div><dt>Motion</dt><dd>{motionLabels[project.answers.motion]}</dd></div><div><dt>Cliente</dt><dd>{clienteLabels[project.answers.cliente]}</dd></div></dl><div className="project-card-bottom"><div><span>Economia</span><strong>{formatCurrency(project.result.precos.economia)}</strong></div><div><span>Equilíbrio</span><strong>{formatCurrency(project.result.precos.equilibrio)}</strong></div><div><span>Experiência</span><strong>{formatCurrency(project.result.precos.experiencia)}</strong></div></div><button className="project-more" onClick={() => setDetailProject(project)}>Ver mais <ArrowUpRight size={16} /></button></article>)}</div> : <div className="projects-empty"><div className="empty-number">00</div><div><h3>{authUser ? "Seu arquivo começa aqui." : "Um lugar para guardar clareza."}</h3><p>{authUser ? (dashboardLoading ? "Carregando seus projetos…" : "Depois de calcular, salve uma estimativa para consultar o escopo e a faixa novamente — de qualquer dispositivo, com a sua conta.") : "A calculadora é livre, sem conta. Crie sua conta FLUI para salvar estimativas, ver seus projetos de qualquer dispositivo e relatar preços reais de forma privada."}</p><button className="line-button" onClick={authUser ? resetCalculator : () => openProfile("cadastrar")}>{authUser ? "Calcular primeiro projeto" : "Criar minha conta"}<ArrowRight size={17} /></button></div></div>}
        {authUser && (
          <div className="dashboard-reports">
            <p className="kicker">RELATOS PRIVADOS</p>
            <h3>Preços reais<br />que você relatou.</h3>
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
              <p>Nenhum relato ainda. Depois de uma estimativa, use “Relatar projeto” para contar quanto um projeto parecido custou de verdade.</p>
            )}
            <div className="account-danger">
              <button className="danger-button" onClick={() => void handleDeleteData()}>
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

      <footer className="site-footer"><div className="footer-brand"><span className="brand-symbol"><img src={LOGO_IMAGE} alt="" /></span></div><p>Clareza para o trabalho criativo.</p><div className="footer-meta"><Link href="/privacidade">Privacidade</Link><span>PRICE ENGINE / MVP</span><span>© 2026 FLUI</span></div></footer>

      {howItWorksOpen && <div className="modal-layer" role="dialog" aria-modal="true" aria-label="Como a estimativa funciona"><button className="modal-scrim" onClick={() => setHowItWorksOpen(false)} aria-label="Fechar explicação" /><div className="info-modal"><div className="modal-top"><span>GUIA RÁPIDO</span><button className="icon-button" onClick={() => setHowItWorksOpen(false)} aria-label="Fechar"><X size={19} /></button></div><h3>Esforço primeiro,<br />preço depois.</h3><div className="guide-list"><div><span>01</span><strong>Horas por etapa</strong><p>Organização, seleção, montagem, áudio, motion e o resto: cada resposta muda as horas da sua etapa, sem multiplicar o projeto inteiro.</p></div><div><span>02</span><strong>Três posicionamentos</strong><p>As mesmas horas valem Economia, Equilíbrio ou Experiência conforme a experiência de quem edita. O Equilíbrio é o preço de referência.</p></div><div><span>03</span><strong>Estimativa beta</strong><p>Os parâmetros ainda estão sendo calibrados com projetos reais — por isso mostramos confiança, faixa de horas e o breakdown completo.</p></div></div><button className="small-blue-button" onClick={() => setHowItWorksOpen(false)}>Entendi <Check size={16} /></button></div></div>}

      {profileOpen && <div className="modal-layer" role="dialog" aria-modal="true" aria-label="Conta FLUI"><button className="modal-scrim" onClick={() => setProfileOpen(false)} aria-label="Fechar janela" /><div className="auth-modal"><div className="modal-top"><span>FLUI / CONTA</span><button className="icon-button" onClick={() => setProfileOpen(false)} aria-label="Fechar"><X size={19} /></button></div><div className="auth-mark"><img src={LOGO_IMAGE} alt="" /></div>
        <h3>{authMode === "cadastrar" ? (pendingSave ? "Salve essa estimativa." : "Crie sua conta.") : authMode === "recuperar" ? "Recuperar senha." : authMode === "nova-senha" ? "Nova senha." : "Bem-vindo de volta."}</h3>
        <p>{!supabaseConfigurado ? AVISO_SEM_SUPABASE : authMode === "cadastrar" ? "Conta de verdade: seus projetos e relatos ficam salvos e você acessa de qualquer dispositivo. A calculadora continua livre, sem conta." : authMode === "recuperar" ? "Digite seu e-mail e enviamos um link para criar uma nova senha." : authMode === "nova-senha" ? "Escolha uma nova senha para a sua conta FLUI." : "Entre para ver seus projetos salvos e seus relatos privados."}</p>
        <form onSubmit={handleAuthSubmit}>
          {authMode === "cadastrar" && <label htmlFor="profile-name">Nome <span className="optional">opcional</span><input id="profile-name" type="text" placeholder="Como podemos te chamar?" value={profileName} onChange={(event) => setProfileName(event.target.value)} /></label>}
          {authMode !== "nova-senha" && <label htmlFor="profile-email">E-mail<input id="profile-email" autoFocus type="email" placeholder="seu@email.com" value={profileEmail} onChange={(event) => setProfileEmail(event.target.value)} /></label>}
          {authMode !== "recuperar" && <label htmlFor="profile-password">{authMode === "nova-senha" ? "Nova senha" : "Senha"}<input id="profile-password" type="password" autoComplete={authMode === "cadastrar" || authMode === "nova-senha" ? "new-password" : "current-password"} placeholder="••••••••" value={profilePassword} onChange={(event) => setProfilePassword(event.target.value)} /></label>}
          {authMode === "cadastrar" && <>
            <div>
              <p className="question-subtitle">De que lado você está?</p>
              <div className="role-toggle"><button className={profileRole === "contratante" ? "active" : ""} onClick={() => setProfileRole("contratante")} type="button">Contratante</button><button className={profileRole === "prestador" ? "active" : ""} onClick={() => setProfileRole("prestador")} type="button">Prestador</button></div>
            </div>
            {pendingSave && <label htmlFor="profile-title">Nome do projeto<input id="profile-title" type="text" value={profileTitle} onChange={(event) => setProfileTitle(event.target.value)} /></label>}
            <label className="consent-line"><input type="checkbox" checked={profileConsent} onChange={(event) => setProfileConsent(event.target.checked)} /><span>Aceito que a FLUI guarde meus dados para manter minha conta, projetos e relatos, conforme a <Link href="/privacidade">Política de Privacidade</Link>.</span></label>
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

      {detailProject && <div className="modal-layer" role="dialog" aria-modal="true" aria-label="Detalhe do projeto"><button className="modal-scrim" onClick={() => setDetailProject(null)} aria-label="Fechar detalhe" /><div className="detail-modal"><div className="modal-top"><span>PROJETO / {formatDate(detailProject.createdAt)}</span><button className="icon-button" onClick={() => setDetailProject(null)} aria-label="Fechar"><X size={19} /></button></div><h3>{detailProject.title}</h3><p className="detail-subtitle">YouTube · {detailProject.answers.duracaoMinutos} minutos · estimativa beta</p><div className="detail-columns"><div><span className="kicker">CONFIGURAÇÃO</span><dl className="detail-list">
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
        <div><dt>Prazo</dt><dd>{detailProject.answers.prazoDias ? `${detailProject.answers.prazoDias} dias` : "Sem pressa"}</dd></div>
      </dl></div><div><span className="kicker">RESULTADO</span><div className="detail-result">
        <span>Economia <strong>{formatCurrency(detailProject.result.precos.economia)}</strong></span>
        <span>Equilíbrio · referência <strong>{formatCurrency(detailProject.result.precos.equilibrio)}</strong></span>
        <span>Experiência <strong>{formatCurrency(detailProject.result.precos.experiencia)}</strong></span>
        <small>≈ {formatHours(detailProject.result.horas.central)} de trabalho (entre {formatHours(detailProject.result.horas.min)} e {formatHours(detailProject.result.horas.max)}) · confiança {confiancaLabels[detailProject.result.confianca.nivel].toLowerCase()} · {detailProject.result.modeloVersao}</small>
        {detailProject.result.ajusteCliente.multiplicador !== 1 && <small>Inclui ajuste de cliente: {detailProject.result.ajusteCliente.rotulo}.</small>}
        {detailProject.result.urgencia && detailProject.result.urgencia.adicionalPercentual > 0 && <small>Inclui adicional de urgência de +{Math.round(detailProject.result.urgencia.adicionalPercentual * 100)}%.</small>}
      </div></div></div><div className="detail-actions"><button className="line-button" onClick={() => openSavedResult(detailProject)}><RefreshCw size={16} />Ver resultado</button><button className="danger-button" onClick={() => void deleteProject(detailProject.id)}><Trash2 size={16} />Excluir</button></div></div></div>}
    </main>
  );
}
