import { Resend } from "resend";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Arquivo simples de persistência. Para produção em maior escala,
// trocar por um banco de dados real (Postgres, etc.) — mas para o
// volume de uma lista de espera em MVP, isso é suficiente e não
// exige nenhuma infraestrutura extra.
const DATA_FILE = path.resolve(__dirname, "waitlist-data.json");

export interface WaitlistEntry {
  email: string;
  role: "contratante" | "prestador";
  createdAt: string;
}

function readEntries(): WaitlistEntry[] {
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, "utf-8"));
  } catch {
    return [];
  }
}

function writeEntries(entries: WaitlistEntry[]) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(entries, null, 2));
}

// Só inicializa o Resend se a chave de API existir — assim o site
// continua funcionando (salvando o cadastro) mesmo antes de você
// configurar o envio de e-mail.
const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

export async function addToWaitlist(email: string, role: "contratante" | "prestador") {
  const entries = readEntries();
  const normalized = email.trim().toLowerCase();

  const already = entries.some((entry) => entry.email === normalized);
  if (!already) {
    entries.push({ email: normalized, role, createdAt: new Date().toISOString() });
    writeEntries(entries);
  }

  if (resend) {
    try {
      await resend.emails.send({
        from: process.env.WAITLIST_FROM_EMAIL || "FLUI <onboarding@resend.dev>",
        to: normalized,
        subject: "Você está na lista de espera da FLUI",
        html: `<p>Oi!</p><p>Recebemos seu cadastro na lista de espera da FLUI como <strong>${role === "contratante" ? "contratante" : "prestador"}</strong>.</p><p>Assim que a próxima etapa abrir, avisamos você por aqui — sem spam.</p><p>— Equipe FLUI</p>`,
      });
    } catch (error) {
      // Um erro no envio do e-mail não deve derrubar o cadastro:
      // a pessoa já está na lista mesmo que o e-mail falhe.
      console.error("Falha ao enviar e-mail de boas-vindas da waitlist:", error);
    }
  } else {
    console.warn("RESEND_API_KEY não configurada — cadastro salvo, e-mail não enviado.");
  }

  return { alreadyExists: already, count: readEntries().length };
}

export function getWaitlistCount(): number {
  return readEntries().length;
}
