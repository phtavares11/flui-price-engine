import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  formatarContadorWaitlist,
  isErroMigracaoWaitlist,
  metadadosWaitlistCadastro,
  waitlistRowToEstado,
} from "./flui-data";

const raiz = resolve(__dirname, "../../..");
const experiencia = readFileSync(
  resolve(raiz, "client/src/pages/FluiExperience.tsx"),
  "utf8",
);
const conta = readFileSync(
  resolve(raiz, "client/src/components/flui/AccountSections.tsx"),
  "utf8",
);
const privacidade = readFileSync(resolve(raiz, "client/src/pages/Privacy.tsx"), "utf8");
const migracao = readFileSync(
  resolve(raiz, "supabase/migrations/20270101150000_unificacao_lista_conta.sql"),
  "utf8",
);
const schema = readFileSync(resolve(raiz, "supabase/schema.sql"), "utf8");

describe("unificação lista × conta — lógica pura", () => {
  it("contador em falha mostra travessão, nunca 00 falso", () => {
    expect(formatarContadorWaitlist(null)).toBe("—");
    expect(formatarContadorWaitlist(0)).toBe("00");
    expect(formatarContadorWaitlist(7)).toBe("07");
    expect(formatarContadorWaitlist(123)).toBe("123");
  });

  it("opt-in do cadastro só existe quando a caixa é marcada", () => {
    expect(
      metadadosWaitlistCadastro({
        aceitou: false,
        papel: "prestador",
        consentimentoEm: "2027-01-01T15:00:00.000Z",
      }),
    ).toEqual({});
    expect(
      metadadosWaitlistCadastro({
        aceitou: true,
        papel: "prestador",
        consentimentoEm: "2027-01-01T15:00:00.000Z",
      }),
    ).toEqual({
      waitlist_optin: true,
      waitlist_papel: "prestador",
      waitlist_consentimento_em: "2027-01-01T15:00:00.000Z",
    });
  });

  it("mapeia estado da lista e reconhece migração pendente", () => {
    expect(
      waitlistRowToEstado({
        email: "a@b.com",
        papel: "contratante",
        criado_em: "2027-01-01T15:00:00.000Z",
        origem: "logado",
        resultado: "criado",
      }),
    ).toEqual({
      email: "a@b.com",
      papel: "contratante",
      criadoEm: "2027-01-01T15:00:00.000Z",
      origem: "logado",
      resultado: "criado",
    });
    expect(isErroMigracaoWaitlist({ code: "PGRST202" })).toBe(true);
    expect(
      isErroMigracaoWaitlist({ message: "Could not find the function public.minha_waitlist" }),
    ).toBe(true);
    expect(isErroMigracaoWaitlist({ code: "23505" })).toBe(false);
  });
});

describe("unificação lista × conta — interface", () => {
  it("sucesso da lista oferece conta com e-mail/papel e saída discreta", () => {
    expect(experiencia).toContain("Criar conta com este e-mail");
    expect(experiencia).toContain("Já tenho conta");
    expect(experiencia).toContain("Agora não");
    expect(experiencia).toContain("openProfileFromWaitlist");
    expect(experiencia).toContain("setProfileConsent(false)");
    expect(experiencia).toContain("setProfileWaitlistConsent(false)");
  });

  it("cadastro tem checkbox opcional desmarcado e consentimentos separados", () => {
    expect(experiencia).toContain("useState(false);\n  const [profileTitle");
    expect(experiencia).toContain(
      "Quero entrar também na lista de espera da próxima etapa",
    );
    expect(experiencia).toContain("São dois aceites diferentes");
    expect(experiencia).toContain("Sua entrada na lista de espera fica guardada");
    expect(experiencia).toContain("Não conseguimos concluir sua entrada na lista agora");
  });

  it("logado entra em um toque e já-na-lista gerencia em /conta", () => {
    expect(experiencia).toContain("Entrar na lista com minha conta");
    expect(experiencia).toContain("Usaremos o e-mail da sua conta:");
    expect(experiencia).toContain("Você já está na lista.");
    expect(experiencia).toContain("Gerenciar na minha conta");
    expect(experiencia).not.toContain("Sair da lista</button>\n                  </div>\n                </div>\n              </>");
  });

  it("/conta mostra estado, entrar, trocar papel, sair e apagar separado", () => {
    expect(conta).toContain("LISTA DE ESPERA");
    expect(conta).toContain("Você ainda não entrou na lista");
    expect(conta).toContain("Sair da lista de espera?");
    expect(conta).toContain("Continuar na lista");
    expect(conta).toContain("Também quero sair da lista de espera");
    expect(conta).toContain("São registros separados");
  });

  it("privacidade explica separação, vínculo e contador só com número", () => {
    expect(privacidade).toContain("Conta e lista de espera são cadastros separados");
    expect(privacidade).toContain("mesmo e-mail");
    expect(privacidade).toContain("nunca os e-mails");
    expect(privacidade).toContain("1º de janeiro de 2027");
  });
});

describe("unificação lista × conta — banco", () => {
  it("migração adiciona vínculo, origem, índices e trigger", () => {
    expect(migracao).toContain("add column if not exists user_id uuid references auth.users (id) on delete set null");
    expect(migracao).toContain("waitlist_origem_check");
    expect(migracao).toContain("waitlist_user_id_unique_idx");
    expect(migracao).toContain("where user_id is not null");
    expect(migracao).toContain("waitlist_atualizado_em");
    expect(schema).toContain("sincronizar_minha_waitlist");
  });

  it("funções são autenticadas, sem parâmetro de e-mail e exigem confirmação", () => {
    for (const nome of [
      "sincronizar_minha_waitlist",
      "vincular_minha_waitlist",
      "concluir_optin_cadastro",
      "minha_waitlist",
      "entrar_lista_logado",
      "trocar_papel_lista",
      "sair_da_lista",
    ]) {
      expect(migracao).toContain(`function public.${nome}`);
      expect(migracao).toContain(`grant execute on function public.${nome}`);
    }
    expect(migracao).not.toMatch(/function public\.\w+\([^)]*email/i);
    expect(migracao).toContain("email_confirmed_at is not null");
    expect(migracao).toContain("revoke all on function public.sair_da_lista() from public, anon");
    expect(migracao).toContain("delete from public.waitlist where user_id = auth.uid()");
  });

  it("insert público não forja vínculo nem origem", () => {
    expect(migracao).toContain("user_id is null");
    expect(migracao).toContain("origem = 'lista'");
    expect(migracao).toContain("grant insert on public.waitlist to anon, authenticated");
    expect(migracao).not.toContain("grant select on public.waitlist");
  });
});
