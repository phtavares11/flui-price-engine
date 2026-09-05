// FLUI — Editorial de Precisão: página principal.
// Hero assimétrico, wizard de uma decisão por tela, resultado editorial e dashboard local.

import { useEffect, useMemo, useState } from "react";
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronDown,
  CircleHelp,
  CircleUserRound,
  Clock3,
  Copy,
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
import {
  calcularOrcamento,
  type Audio,
  type Categoria,
  type Material,
  type Motion,
  type OrcamentoInput,
  type OrcamentoResult,
} from "@/lib/pricing-engine";

type Step = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
type WizardAnswers = Partial<OrcamentoInput>;

type SavedProject = {
  id: string;
  title: string;
  answers: OrcamentoInput;
  result: OrcamentoResult;
  createdAt: string;
};

const HERO_IMAGE = "/manus-storage/flui-hero-editorial_2aecb8cb.jpg";
const LOGO_IMAGE = "/manus-storage/flui-mark_b7fbcf61.png";
const CATEGORY_IMAGES = {
  institucional: "/manus-storage/flui-category-institutional_0ca1ec49.jpg",
  youtube: "/manus-storage/flui-category-youtube_326a7ee2.jpg",
  autoral: "/manus-storage/flui-category-authorial_106dd5d7.jpg",
};

const initialAnswers: WizardAnswers = {
  categoria: undefined,
  duracaoMinutos: undefined,
  audio: undefined,
  motion: undefined,
  material: undefined,
  prazoDiasPedido: undefined,
};

const projectLabels: Record<Categoria, string> = {
  institucional: "Institucional / comercial",
  youtube: "YouTube padrão",
  autoral: "Autoral / documental",
};
const audioLabels: Record<Audio, string> = {
  basico: "Básico",
  moderado: "Moderado",
  completo: "Completo",
};
const motionLabels: Record<Motion, string> = {
  nenhum: "Nenhum",
  simples: "Simples",
  elaborado: "Elaborado",
};
const materialLabels: Record<Material, string> = {
  organizado: "Organizado",
  parcial: "Parcialmente organizado",
  desorganizado: "Desorganizado",
};

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  }).format(value);

const formatDate = (value: string) =>
  new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", year: "numeric" })
    .format(new Date(value))
    .replace(" de ", " ");

function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [step, setStep] = useState<Step>(0);
  const [answers, setAnswers] = useState<WizardAnswers>(initialAnswers);
  const [result, setResult] = useState<OrcamentoResult | null>(null);
  const [categoryHelpOpen, setCategoryHelpOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportSent, setReportSent] = useState(false);
  const [waitlistRole, setWaitlistRole] = useState<"contratante" | "prestador">("contratante");
  const [waitlistEmail, setWaitlistEmail] = useState("");
  const [waitlistSent, setWaitlistSent] = useState(false);
  const [waitlistError, setWaitlistError] = useState("");
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"entrar" | "criar">("entrar");
  const [authEmail, setAuthEmail] = useState("");
  const [authTitle, setAuthTitle] = useState("Meu projeto");
  const [authError, setAuthError] = useState("");
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [projects, setProjects] = useState<SavedProject[]>([]);
  const [pendingSave, setPendingSave] = useState(false);
  const [detailProject, setDetailProject] = useState<SavedProject | null>(null);
  const [reportPrice, setReportPrice] = useState("");
  const [reportComment, setReportComment] = useState("");
  const [durationError, setDurationError] = useState("");

  useEffect(() => {
    const storedUser = window.localStorage.getItem("flui-user-email");
    const storedProjects = window.localStorage.getItem("flui-projects");
    if (storedUser) setUserEmail(storedUser);
    if (storedProjects) {
      try {
        setProjects(JSON.parse(storedProjects));
      } catch {
        window.localStorage.removeItem("flui-projects");
      }
    }
  }, []);

  useEffect(() => {
    if (userEmail) window.localStorage.setItem("flui-user-email", userEmail);
    else window.localStorage.removeItem("flui-user-email");
  }, [userEmail]);

  useEffect(() => {
    window.localStorage.setItem("flui-projects", JSON.stringify(projects));
  }, [projects]);

  const progress = useMemo(() => {
    if (step === 0) return 0;
    if (step >= 7) return 100;
    return Math.round((step / 6) * 100);
  }, [step]);

  const scrollTo = (id: string) => {
    setMenuOpen(false);
    window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }), 20);
  };

  const beginCalculator = () => {
    setStep(0);
    scrollTo("calculadora");
  };

  const resetCalculator = () => {
    setAnswers(initialAnswers);
    setResult(null);
    setStep(0);
    setDurationError("");
    setReportOpen(false);
    setReportSent(false);
    window.setTimeout(() => document.getElementById("calculadora")?.scrollIntoView({ behavior: "smooth", block: "start" }), 20);
  };

  const choose = <K extends keyof WizardAnswers>(key: K, value: NonNullable<WizardAnswers[K]>) => {
    setAnswers((current) => ({ ...current, [key]: value }));
    setDurationError("");
    if (step !== 0 && step < 6) {
      window.setTimeout(() => setStep((current) => (current + 1) as Step), 180);
    }
  };

  const validateStep = () => {
    if (step === 1 && !answers.categoria) return "Selecione uma opção para continuar.";
    if (step === 2 && (!answers.duracaoMinutos || answers.duracaoMinutos <= 0)) return "Informe uma duração maior que zero.";
    if (step === 3 && !answers.audio) return "Selecione uma opção para continuar.";
    if (step === 4 && !answers.motion) return "Selecione uma opção para continuar.";
    if (step === 5 && !answers.material) return "Selecione uma opção para continuar.";
    if (step === 6 && answers.prazoDiasPedido !== undefined && answers.prazoDiasPedido <= 0) return "Informe um prazo maior que zero ou pule esta etapa.";
    return "";
  };

  const finishCalculation = (prazoDiasPedido: number | undefined) => {
    const payload: OrcamentoInput = {
      categoria: answers.categoria as Categoria,
      duracaoMinutos: answers.duracaoMinutos as number,
      audio: answers.audio as Audio,
      motion: answers.motion as Motion,
      material: answers.material as Material,
      prazoDiasPedido,
    };
    setStep(7);
    window.setTimeout(() => {
      setResult(calcularOrcamento(payload));
      setStep(8);
      window.setTimeout(() => document.getElementById("resultado")?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
    }, 1000);
  };

  const nextStep = () => {
    const error = validateStep();
    if (error) {
      setDurationError(error);
      return;
    }
    setDurationError("");
    if (step === 6) {
      finishCalculation(answers.prazoDiasPedido);
      return;
    }
    setStep((current) => (current + 1) as Step);
  };

  const previousStep = () => {
    if (step > 1 && step < 7) setStep((current) => (current - 1) as Step);
    else if (step === 1) setStep(0);
  };

  const skipDeadline = () => {
    setAnswers((current) => ({ ...current, prazoDiasPedido: undefined }));
    setDurationError("");
    finishCalculation(undefined);
  };

  const setDuration = (value: number | undefined) => {
    setAnswers((current) => ({ ...current, duracaoMinutos: value }));
    setDurationError("");
  };

  const saveProject = (title = "Meu projeto") => {
    if (!result || !answers.categoria || !answers.duracaoMinutos || !answers.audio || !answers.motion || !answers.material) return;
    const project: SavedProject = {
      id: `${Date.now()}`,
      title: title.trim() || "Meu projeto",
      answers: {
        categoria: answers.categoria,
        duracaoMinutos: answers.duracaoMinutos,
        audio: answers.audio,
        motion: answers.motion,
        material: answers.material,
        prazoDiasPedido: answers.prazoDiasPedido,
      },
      result,
      createdAt: new Date().toISOString(),
    };
    setProjects((current) => [project, ...current]);
    setPendingSave(false);
    toast.success("Estimativa salva nos seus projetos.");
  };

  const openSave = () => {
    if (!result) return;
    if (userEmail) saveProject();
    else {
      setPendingSave(true);
      setAuthMode("criar");
      setAuthOpen(true);
    }
  };

  const handleAuthSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isValidEmail(authEmail)) {
      setAuthError("Digite um e-mail válido para continuar.");
      return;
    }
    setUserEmail(authEmail.trim().toLowerCase());
    setAuthOpen(false);
    setAuthError("");
    if (pendingSave) window.setTimeout(() => saveProject(authTitle), 20);
    else toast.success(authMode === "criar" ? "Conta criada neste dispositivo." : "Você entrou na sua conta local.");
  };

  const openAuth = (mode: "entrar" | "criar") => {
    setAuthMode(mode);
    setAuthError("");
    setAuthOpen(true);
    setMenuOpen(false);
  };

  const logout = () => {
    setUserEmail(null);
    toast("Você saiu da conta neste dispositivo.");
  };

  const handleWaitlistSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isValidEmail(waitlistEmail)) {
      setWaitlistError("Digite um e-mail válido.");
      return;
    }
    setWaitlistError("");
    try {
      const response = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: waitlistEmail.trim().toLowerCase(), role: waitlistRole }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        setWaitlistError(data?.error || "Não foi possível concluir o cadastro. Tente novamente.");
        return;
      }
      window.localStorage.setItem("flui-waitlist-email", waitlistEmail.trim().toLowerCase());
      setWaitlistSent(true);
    } catch (error) {
      setWaitlistError("Não foi possível conectar ao servidor. Tente novamente em instantes.");
    }
  };

  const handleReportSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setReportSent(true);
    toast.success("Obrigado por contribuir com a FLUI.");
  };

  const deleteProject = (id: string) => {
    setProjects((current) => current.filter((project) => project.id !== id));
    setDetailProject(null);
    toast("Projeto removido.");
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
              <button onClick={() => scrollTo("projetos")}><span>04</span>Projetos salvos<ArrowUpRight size={18} /></button>
            </nav>
            <div className="menu-account">
              {userEmail ? (
                <><div className="account-line"><CircleUserRound size={19} /><div><span>Conta local</span><strong>{userEmail}</strong></div></div><button className="text-button" onClick={logout}><LogOut size={16} />Sair</button></>
              ) : (
                <><p>Salve estimativas e consulte seus projetos depois.</p><div className="account-actions"><button className="text-button" onClick={() => openAuth("entrar")}>Entrar</button><button className="small-blue-button" onClick={() => openAuth("criar")}>Criar conta</button></div></>
              )}
            </div>
          </aside>
        </div>
      )}

      <section id="top" className="hero-section">
        <div className="hero-copy">
          <p className="eyebrow"><span className="eyebrow-dot" />FLUI PRICE ENGINE / MVP</p>
          <h1>DESCUBRA O<br /><em>VALOR</em> DO SEU<br />PROJETO.</h1>
          <p className="hero-deck">Uma estimativa inteligente para contratar serviços criativos e técnicos com mais clareza, antes de publicar na FLUI.</p>
          <div className="hero-signals">
            <span><Sparkles size={16} strokeWidth={1.7} />Base demonstrativa transparente</span>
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
          <div className="manifesto-side"><p>Quanto custa um vídeo não depende apenas de quantos minutos ele terá. A FLUI transforma características do trabalho em uma leitura simples de esforço — sem fórmulas genéricas de hora × minuto.</p><button className="line-button" onClick={beginCalculator}>Entender meu projeto <ArrowRight size={17} /></button></div>
        </div>
        <div className="process-strip"><div className="process-item"><span>01</span><strong>5 perguntas</strong><small>sobre o projeto</small></div><div className="process-connector" /><div className="process-item"><span>02</span><strong>Esforço</strong><small>organizado por sinais</small></div><div className="process-connector" /><div className="process-item process-accent"><span>03</span><strong>Faixa de preço</strong><small>orientativa e clara</small></div></div>
      </section>

      <section id="calculadora" className="calculator-section section-pad">
        <div className="section-index"><span>03</span><span>CALCULADORA</span></div>
        <div className="calculator-heading"><div><p className="kicker">UMA DECISÃO POR VEZ</p><h2>Vamos dimensionar<br />o seu projeto.</h2></div><p className="calculator-note">A resposta fica guardada enquanto você avança. Você pode voltar e ajustar qualquer etapa.</p></div>

        <div className="wizard-shell">
          <div className="wizard-rail">
            <div className="wizard-rail-top"><span>FLUI / ENGINE</span><span>{step >= 8 ? "RESULTADO" : step === 7 ? "PROCESSANDO" : step === 0 ? "INTRO" : `${step.toString().padStart(2, "0")} / 06`}</span></div>
            <div className="progress-rail-body"><div className="progress-track"><div className="progress-fill" style={{ transform: `scaleX(${progress / 100})` }} /></div><div className="progress-steps">{[1, 2, 3, 4, 5, 6].map((item) => <span key={item} className={step >= item ? "active" : ""}>{item.toString().padStart(2, "0")}</span>)}</div></div>
            <div className="wizard-rail-bottom"><span>ESTIMATIVA</span><span>01 — 06</span></div>
          </div>

          <div className="wizard-content">
            {step === 0 && <div className="wizard-intro step-enter"><p className="eyebrow">COMECE POR AQUI</p><h3>NÃO SABE QUANTO<br /><em>COBRAR</em> OU PAGAR<br />POR UM VÍDEO?</h3><p>Responda 5 perguntas rápidas e veja uma faixa de preço orientativa, baseada em como profissionais trabalham — não em fórmulas genéricas.</p><button className="primary-button" onClick={() => setStep(1)}>Começar <ArrowRight size={18} /></button><div className="intro-footnote"><Zap size={15} /> Sem login. Leva menos de 2 minutos.</div></div>}

            {step >= 1 && step <= 6 && <div className="wizard-question step-enter" key={step}>
              <div className="question-top"><p className="eyebrow">ETAPA {step} / 06</p><button className="back-link" onClick={previousStep}><ArrowLeft size={15} />Voltar</button></div>
              {step === 1 && <><h3>QUE TIPO DE VÍDEO<br />VOCÊ QUER PRECIFICAR?</h3><p className="question-help">Escolha o formato que mais se aproxima da intenção do seu projeto.</p><div className="choice-grid choice-grid-three">{(["institucional", "youtube", "autoral"] as Categoria[]).map((category) => <button key={category} className={`choice-card image-choice ${answers.categoria === category ? "selected" : ""}`} onClick={() => choose("categoria", category)}><span className="choice-image"><img src={CATEGORY_IMAGES[category]} alt="" /></span><span className="choice-content"><strong>{projectLabels[category]}</strong><small>{category === "institucional" ? "Roteiro e material já prontos, com briefing claro." : category === "youtube" ? "Edição comum, com algum motion, sem criar conteúdo do zero." : "Roteiro original, produção de conteúdo e motion mais elaborado."}</small></span><span className="choice-check">{answers.categoria === category ? <Check size={16} /> : <ArrowUpRight size={16} />}</span></button>)}</div><button className="help-link" onClick={() => setCategoryHelpOpen(true)}><CircleHelp size={16} />Não sei qual escolher</button></>}

              {step === 2 && <><h3>QUANTO TEMPO VAI DURAR<br />O VÍDEO PRONTO?</h3><p className="question-help">Considere o vídeo final, não a quantidade de material bruto.</p><div className="duration-chips">{[{ label: "Até 1 min", value: 1 }, { label: "Vídeo curto", sub: "2–5 min", value: 3 }, { label: "Vídeo médio", sub: "5–15 min", value: 10 }, { label: "Vídeo longo", sub: "15–30 min", value: 20 }, { label: "Documentário", sub: "30 min+", value: 40 }].map((item) => <button key={item.value} className={answers.duracaoMinutos === item.value ? "duration-chip selected" : "duration-chip"} onClick={() => setDuration(item.value)}><strong>{item.label}</strong>{item.sub && <small>{item.sub}</small>}<span>{item.value}<i>min</i></span></button>)}</div><label className="exact-duration"><span>Ou digite a duração exata:</span><div><input type="number" min="1" value={answers.duracaoMinutos ?? ""} onChange={(event) => setDuration(event.target.value ? Number(event.target.value) : undefined)} aria-label="Duração exata em minutos" /><span>minutos</span></div></label></>}

              {step === 3 && <><h3>COMO VAI SER O TRABALHO<br />DE ÁUDIO?</h3><p className="question-help">Pense no quanto de criação e acabamento sonoro será necessário.</p><div className="choice-stack">{(["basico", "moderado", "completo"] as Audio[]).map((audio) => <button key={audio} className={`text-choice ${answers.audio === audio ? "selected" : ""}`} onClick={() => choose("audio", audio)}><span className="text-choice-number">0{audio === "basico" ? 1 : audio === "moderado" ? 2 : 3}</span><span><strong>{audioLabels[audio]}</strong><small>{audio === "basico" ? "Só limpar e equilibrar a voz, sem trilha ou efeitos elaborados." : audio === "moderado" ? "Trilha e efeitos sonoros já fornecidos, só encaixar e ajustar." : "Buscar trilha, criar sound design e mixar tudo do zero."}</small></span><span className="choice-check">{answers.audio === audio ? <Check size={16} /> : <ArrowRight size={16} />}</span></button>)}</div></>}

              {step === 4 && <><h3>O VÍDEO VAI TER<br /><em>MOTION GRAPHICS</em>?</h3><p className="question-help">Considere elementos animados além dos cortes e transições.</p><div className="choice-stack">{(["nenhum", "simples", "elaborado"] as Motion[]).map((motion) => <button key={motion} className={`text-choice ${answers.motion === motion ? "selected" : ""}`} onClick={() => choose("motion", motion)}><span className="text-choice-number">0{motion === "nenhum" ? 1 : motion === "simples" ? 2 : 3}</span><span><strong>{motionLabels[motion]}</strong><small>{motion === "nenhum" ? "Só cortes e transições simples." : motion === "simples" ? "Textos animados, lower thirds e transições básicas." : "Infográficos, animações customizadas e vetores."}</small></span><span className="choice-check">{answers.motion === motion ? <Check size={16} /> : <ArrowRight size={16} />}</span></button>)}</div></>}

              {step === 5 && <><h3>EM QUE ESTADO ESTÁ<br />O MATERIAL?</h3><p className="question-help">O ponto de partida do material também muda o esforço necessário.</p><div className="choice-stack">{(["organizado", "parcial", "desorganizado"] as Material[]).map((material) => <button key={material} className={`text-choice ${answers.material === material ? "selected" : ""}`} onClick={() => choose("material", material)}><span className="text-choice-number">0{material === "organizado" ? 1 : material === "parcial" ? 2 : 3}</span><span><strong>{materialLabels[material]}</strong><small>{material === "organizado" ? "Já selecionado, com nomes e pastas claras." : material === "parcial" ? "Existe, mas precisa de algum trabalho de triagem." : "Muito material bruto, sem seleção prévia."}</small></span><span className="choice-check">{answers.material === material ? <Check size={16} /> : <ArrowRight size={16} />}</span></button>)}</div></>}

              {step === 6 && <><h3>EM QUANTOS DIAS<br />ESSE VÍDEO PRECISA<br />FICAR PRONTO?</h3><p className="question-help">Opcional — pule se ainda não souber. Um prazo curto pode alterar a faixa recomendada.</p><label className="deadline-input"><span>Prazo solicitado</span><div><input type="number" min="1" placeholder="—" value={answers.prazoDiasPedido ?? ""} onChange={(event) => setAnswers((current) => ({ ...current, prazoDiasPedido: event.target.value ? Number(event.target.value) : undefined }))} aria-label="Prazo solicitado em dias" /><span>dias</span></div></label><div className="question-actions"><button className="primary-button" onClick={nextStep}>Continuar <ArrowRight size={18} /></button><button className="skip-button" onClick={skipDeadline}>Pular esta etapa <ChevronDown size={16} /></button></div></>}
              {durationError && <p className="form-error" role="alert">{durationError}</p>}
              {step !== 6 && step !== 0 && <div className="question-actions compact"><button className="primary-button" onClick={nextStep}>Continuar <ArrowRight size={18} /></button></div>}
            </div>}

            {step === 7 && <div className="processing-state step-enter"><div className="processing-orbit"><span /><span /><span /></div><p className="eyebrow">FLUI / ENGINE</p><h3>ANALISANDO<br />O PROJETO<span>...</span></h3><p>Cruzando as características do projeto para estimar o esforço necessário.</p></div>}

            {step === 8 && result && <div className="result-preview step-enter"><div className="result-preview-kicker"><span>RESULTADO PRONTO</span><span>06 / 06</span></div><h3>O VALOR DO<br /><em>SEU PROJETO.</em></h3><div className="result-mini"><span>PONTO DE PARTIDA</span><strong>{formatCurrency(result.preco.typical)}</strong></div><div className="result-mini-range"><span>A PARTIR DE <b>{formatCurrency(result.preco.low)}</b></span><span>ATÉ <b>{formatCurrency(result.preco.high)}</b></span></div><button className="primary-button" onClick={() => document.getElementById("resultado")?.scrollIntoView({ behavior: "smooth", block: "start" })}>Ver resultado completo <ArrowDownRight size={18} /></button><button className="line-button" onClick={resetCalculator}><FilePlus2 size={16} />Calcular outro projeto</button></div>}
          </div>
        </div>
      </section>

      {step === 8 && result && <section id="resultado" className="result-section section-pad">
        <div className="section-index"><span>04</span><span>RESULTADO</span></div>
        <div className="result-header"><div><p className="kicker">UMA LEITURA DO SEU ESCOPO</p><h2>O valor do<br /><em>seu projeto.</em></h2></div><div className="result-header-actions"><button className="line-button" onClick={() => { setStep(1); window.setTimeout(() => document.getElementById("calculadora")?.scrollIntoView({ behavior: "smooth" }), 30); }}><Pencil size={16} />Ajustar respostas</button><button className="line-button" onClick={resetCalculator}><FilePlus2 size={16} />Calcular novo projeto</button><button className="primary-button" onClick={openSave}><Save size={17} />Salvar projeto</button></div></div>
        <div className="result-board">
          <div className="result-typical"><span className="result-label">PONTO DE PARTIDA</span><strong>{formatCurrency(result.preco.typical)}</strong><p>Faixa recomendada: {formatCurrency(result.preco.low)} a {formatCurrency(result.preco.high)}, com {formatCurrency(result.preco.typical)} como ponto de partida mais equilibrado para esse tipo de projeto.</p></div>
          <div className="result-range"><div><span>FAIXA INFERIOR</span><strong>{formatCurrency(result.preco.low)}</strong><small>Preço de referência mais baixo.</small></div><div className="range-recommended"><span>RECOMENDADO</span><strong>{formatCurrency(result.preco.typical)}</strong><small>Ponto de partida mais equilibrado.</small></div><div><span>FAIXA SUPERIOR</span><strong>{formatCurrency(result.preco.high)}</strong><small>Para maior complexidade ou escopo.</small></div></div>
        </div>
        {result.urgencia && result.urgencia.adicionalAplicado !== "0%" && <p className="urgency-note"><Zap size={15} />Este valor já inclui um acréscimo de {result.urgencia.adicionalAplicado} devido ao prazo solicitado.</p>}
        <div className="transparency-note"><Info size={18} /><p>Essa é uma estimativa orientativa baseada em como profissionais reais trabalham — não é um preço fixo de mercado.</p></div>
        <div className="result-cta"><div><p className="kicker">PRÓXIMO MOVIMENTO</p><h3>Quer transformar<br />essa estimativa em um projeto?</h3><p>Encontre profissionais ou publique seu projeto na FLUI.</p></div><button className="primary-button" onClick={() => scrollTo("waitlist")}>Conheça a FLUI <ArrowUpRight size={18} /></button></div>
        <div className="feedback-block"><div><p className="kicker">CONTRIBUA COM A BASE</p><h3>Você já executou<br />um projeto parecido?</h3><p>Ajude a FLUI a melhorar suas estimativas.</p></div>{reportSent ? <div className="feedback-success"><Check size={20} /><strong>Contribuição recebida.</strong><span>Obrigado por ajudar a deixar o mercado mais claro.</span></div> : <button className="line-button" onClick={() => setReportOpen((current) => !current)}>Relatar projeto <ArrowRight size={17} /></button>}</div>
        {reportOpen && !reportSent && <form className="feedback-form" onSubmit={handleReportSubmit}><label>Valor cobrado/pago<input required type="number" min="1" placeholder="R$" value={reportPrice} onChange={(event) => setReportPrice(event.target.value)} /></label><label>Observação <span className="optional">opcional</span><textarea rows={2} placeholder="O que mais influenciou esse projeto?" value={reportComment} onChange={(event) => setReportComment(event.target.value)} /></label><button className="small-blue-button" type="submit">Enviar contribuição <ArrowRight size={16} /></button></form>}
      </section>}

      <section id="waitlist" className="waitlist-section section-pad">
        <div className="section-index section-index-light"><span>05</span><span>LISTA DE ESPERA</span></div>
        <div className="waitlist-layout"><div className="waitlist-copy"><p className="kicker">A PRÓXIMA FLUI</p><h2>Lista de espera<br /><em>da FLUI.</em></h2><p className="waitlist-lede">Em breve, o marketplace completo. Match entre quem contrata e quem entrega, com preço transparente desde o primeiro contato.</p><div className="waitlist-count"><strong>00</strong><span>NA LISTA</span></div><div className="waitlist-progress"><div className="waitlist-progress-fill" /><div className="waitlist-milestones"><span><i className="yellow-dot" />100 <small>Confirmamos que existe demanda</small></span><span><i className="green-dot" />500 <small>FLUI abre em beta para esse grupo</small></span><span><i className="blue-dot" />1000 <small>Lançamento completo</small></span></div></div></div><div className="waitlist-card"><div className="waitlist-card-top"><span>ENTRAR NA LISTA</span><span>FLUI / 2026</span></div><h3>De que lado<br />você está?</h3><div className="role-toggle"><button className={waitlistRole === "contratante" ? "active" : ""} onClick={() => setWaitlistRole("contratante")} type="button">Contratante</button><button className={waitlistRole === "prestador" ? "active" : ""} onClick={() => setWaitlistRole("prestador")} type="button">Prestador</button></div>{waitlistSent ? <div className="waitlist-success"><Check size={24} /><strong>Você está na lista.</strong><span>Quando a próxima etapa abrir, avisaremos por e-mail.</span></div> : <form onSubmit={handleWaitlistSubmit}><label htmlFor="waitlist-email">Seu melhor e-mail</label><div className="email-field"><Mail size={17} /><input id="waitlist-email" type="email" placeholder="seu@email.com" value={waitlistEmail} onChange={(event) => setWaitlistEmail(event.target.value)} /></div>{waitlistError && <p className="form-error">{waitlistError}</p>}<button className="primary-button full-button" type="submit">Entrar <ArrowRight size={18} /></button></form>}<p className="card-footnote"><span className="yellow-dot" />Sem spam. Só notícias sobre a próxima FLUI.</p></div></div>
      </section>

      <section id="projetos" className="projects-section section-pad">
        <div className="section-index"><span>06</span><span>ÁREA DO USUÁRIO</span></div>
        <div className="projects-header"><div><p className="kicker">SEU ARQUIVO DE ESTIMATIVAS</p><h2>Projetos<br /><em>feitos.</em></h2></div><div className="projects-header-right">{userEmail ? <><div className="project-count"><strong>{projects.length.toString().padStart(2, "0")}</strong><span>projetos<br />calculados</span></div><button className="primary-button" onClick={resetCalculator}><FilePlus2 size={17} />Novo projeto</button></> : <button className="line-button" onClick={() => openAuth("entrar")}><CircleUserRound size={17} />Entrar para ver projetos</button>}</div></div>
        {userEmail && projects.length > 0 ? <div className="projects-grid">{projects.map((project, index) => <article className="project-card" key={project.id}><div className="project-card-top"><span>{(index + 1).toString().padStart(2, "0")}</span><span>{formatDate(project.createdAt)}</span></div><h3>{project.title}</h3><p className="project-duration">{project.answers.duracaoMinutos} MIN · {projectLabels[project.answers.categoria]}</p><dl><div><dt>Áudio</dt><dd>{audioLabels[project.answers.audio]}</dd></div><div><dt>Motion</dt><dd>{motionLabels[project.answers.motion]}</dd></div><div><dt>Material</dt><dd>{materialLabels[project.answers.material]}</dd></div><div><dt>Prazo</dt><dd>{project.answers.prazoDiasPedido ? `${project.answers.prazoDiasPedido} dias` : "Não definido"}</dd></div></dl><div className="project-card-bottom"><div><span>Menor</span><strong>{formatCurrency(project.result.preco.low)}</strong></div><div><span>Típico</span><strong>{formatCurrency(project.result.preco.typical)}</strong></div><div><span>Maior</span><strong>{formatCurrency(project.result.preco.high)}</strong></div></div><button className="project-more" onClick={() => setDetailProject(project)}>Ver mais <ArrowUpRight size={16} /></button></article>)}</div> : <div className="projects-empty"><div className="empty-number">00</div><div><h3>{userEmail ? "Seu arquivo começa aqui." : "Um lugar para guardar clareza."}</h3><p>{userEmail ? "Depois de calcular, salve uma estimativa para consultar as configurações e a faixa novamente." : "Crie uma conta ou entre para salvar estimativas e acompanhar os projetos que você dimensionou."}</p><button className="line-button" onClick={userEmail ? resetCalculator : () => openAuth("criar")}>{userEmail ? "Calcular primeiro projeto" : "Criar conta"}<ArrowRight size={17} /></button></div></div>}
      </section>

      <footer className="site-footer"><div className="footer-brand"><span className="brand-symbol"><img src={LOGO_IMAGE} alt="" /></span></div><p>Clareza para o trabalho criativo.</p><div className="footer-meta"><span>PRICE ENGINE / MVP</span><span>© 2026 FLUI</span></div></footer>

      {categoryHelpOpen && <div className="modal-layer" role="dialog" aria-modal="true" aria-label="Como escolher o tipo de projeto"><button className="modal-scrim" onClick={() => setCategoryHelpOpen(false)} aria-label="Fechar explicação" /><div className="info-modal"><div className="modal-top"><span>GUIA RÁPIDO</span><button className="icon-button" onClick={() => setCategoryHelpOpen(false)} aria-label="Fechar"><X size={19} /></button></div><h3>Escolha pelo jeito<br />que o projeto nasce.</h3><div className="guide-list"><div><span>01</span><strong>Institucional / comercial</strong><p>Você já tem briefing, roteiro ou material encaminhado.</p></div><div><span>02</span><strong>YouTube padrão</strong><p>Existe uma cadência de edição e parte do conteúdo já está definida.</p></div><div><span>03</span><strong>Autoral / documental</strong><p>O trabalho envolve criar a narrativa, pesquisar ou desenvolver uma linguagem própria.</p></div></div><button className="small-blue-button" onClick={() => setCategoryHelpOpen(false)}>Entendi <Check size={16} /></button></div></div>}

      {authOpen && <div className="modal-layer" role="dialog" aria-modal="true" aria-label="Conta FLUI"><button className="modal-scrim" onClick={() => setAuthOpen(false)} aria-label="Fechar janela" /><div className="auth-modal"><div className="modal-top"><span>FLUI / CONTA</span><button className="icon-button" onClick={() => setAuthOpen(false)} aria-label="Fechar"><X size={19} /></button></div><div className="auth-mark"><img src={LOGO_IMAGE} alt="" /></div><h3>{pendingSave ? "Salve essa estimativa." : authMode === "criar" ? "Crie seu espaço." : "Entre na FLUI."}</h3><p>{pendingSave ? "Crie uma conta para acessar esse projeto depois." : "Uma conta simples para guardar seu histórico de estimativas."}</p><form onSubmit={handleAuthSubmit}><label htmlFor="auth-email">E-mail<input id="auth-email" autoFocus type="email" placeholder="seu@email.com" value={authEmail} onChange={(event) => setAuthEmail(event.target.value)} /></label>{pendingSave && <label htmlFor="auth-title">Nome do projeto<input id="auth-title" type="text" value={authTitle} onChange={(event) => setAuthTitle(event.target.value)} /></label>}{authError && <p className="form-error">{authError}</p>}<button className="primary-button full-button" type="submit">{pendingSave ? "Salvar estimativa" : authMode === "criar" ? "Criar conta" : "Entrar"}<ArrowRight size={18} /></button></form><button className="auth-switch" onClick={() => setAuthMode((current) => current === "criar" ? "entrar" : "criar")}>{authMode === "criar" ? "Já tenho uma conta" : "Ainda não tenho conta"}</button><p className="modal-footnote">No MVP estático, seus dados ficam salvos neste dispositivo.</p></div></div>}

      {detailProject && <div className="modal-layer" role="dialog" aria-modal="true" aria-label="Detalhe do projeto"><button className="modal-scrim" onClick={() => setDetailProject(null)} aria-label="Fechar detalhe" /><div className="detail-modal"><div className="modal-top"><span>PROJETO / {formatDate(detailProject.createdAt)}</span><button className="icon-button" onClick={() => setDetailProject(null)} aria-label="Fechar"><X size={19} /></button></div><h3>{detailProject.title}</h3><p className="detail-subtitle">{projectLabels[detailProject.answers.categoria]} · {detailProject.answers.duracaoMinutos} minutos</p><div className="detail-columns"><div><span className="kicker">CONFIGURAÇÃO</span><dl className="detail-list"><div><dt>Tipo de projeto</dt><dd>{projectLabels[detailProject.answers.categoria]}</dd></div><div><dt>Duração</dt><dd>{detailProject.answers.duracaoMinutos} minutos</dd></div><div><dt>Áudio</dt><dd>{audioLabels[detailProject.answers.audio]}</dd></div><div><dt>Motion</dt><dd>{motionLabels[detailProject.answers.motion]}</dd></div><div><dt>Material</dt><dd>{materialLabels[detailProject.answers.material]}</dd></div><div><dt>Prazo</dt><dd>{detailProject.answers.prazoDiasPedido ? `${detailProject.answers.prazoDiasPedido} dias` : "Não definido"}</dd></div></dl></div><div><span className="kicker">RESULTADO</span><div className="detail-result"><span>Faixa inferior <strong>{formatCurrency(detailProject.result.preco.low)}</strong></span><span>Recomendado <strong>{formatCurrency(detailProject.result.preco.typical)}</strong></span><span>Faixa superior <strong>{formatCurrency(detailProject.result.preco.high)}</strong></span>{detailProject.result.urgencia && detailProject.result.urgencia.adicionalAplicado !== "0%" && <small>Inclui ajuste de urgência de {detailProject.result.urgencia.adicionalAplicado}.</small>}</div></div></div><div className="detail-actions"><button className="line-button" onClick={() => { setAnswers(detailProject.answers); setResult(detailProject.result); setStep(8); setDetailProject(null); window.setTimeout(() => document.getElementById("resultado")?.scrollIntoView({ behavior: "smooth" }), 30); }}><RefreshCw size={16} />Recalcular</button><button className="danger-button" onClick={() => deleteProject(detailProject.id)}><Trash2 size={16} />Excluir</button></div></div></div>}
    </main>
  );
}
