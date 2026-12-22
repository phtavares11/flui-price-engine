# FLUI — Calculadora de preços (Price Engine)

Calculadora que ajuda quem quer contratar edição de vídeo a entender quanto
um projeto deveria custar, com faixa por posicionamento profissional
(Economia / Equilíbrio / Experiência), horas estimadas por etapa e
explicação fator a fator. É a porta de entrada do marketplace de talentos
da FLUI.

**Estado atual:** motor de cálculo v2 (beta) para **YouTube longo** e
**vídeos curtos** (Reels, Shorts e TikTok, avulso ou pacote),
rodando 100% fora do Manus, com conta real via Supabase (fase B) e
arquitetura de páginas (fase C): a calculadora é livre sem login na
landing (`/`); quem está logado calcula em `/calcular` e acessa
`/projetos`, `/relatos` e `/conta` pelo menu lateral. Entrar serve para
salvar projetos, ver de qualquer dispositivo e relatar preços reais de
forma privada — e, ao entrar, a pessoa cai sempre em `/conta`. Os
parâmetros do motor são hipóteses em calibração — a estimativa é uma
referência, não um preço fixo.

## Como rodar

Pré-requisitos: Node 20+ e pnpm 10.

```bash
pnpm install
pnpm dev        # desenvolvimento (Vite)
pnpm test       # testes do motor (Vitest)
pnpm check      # typecheck (TypeScript)
pnpm build      # build de produção (client + server)
pnpm start      # servidor Express com o build (waitlist local)
```

## Estrutura

- `client/src/lib/pricing/` — Pricing Engine v2: função pura tipada
  (`estimarPreco`), Biblioteca de Esforço por categoria, configurações
  versionadas (`config/youtube-longform.ts` e `config/videos-curtos.ts`),
  explicação e testes com casos dourados. Vídeos curtos consideram origem,
  quantidade, duração média, gancho, legenda e eficiência de série/template;
  o resultado mostra total do lote e média por vídeo. Não há multiplicador
  regional.
- `client/src/pages/` — endereços do site: `Home` (landing), `Calcular`,
  `Projetos`, `Relatos`, `Conta` e `Privacy`. Todos renderizam a mesma
  experiência (`FluiExperience.tsx`): a calculadora é um componente só,
  usado na landing pelo visitante e em `/calcular` por quem está logado.
- `client/src/components/flui/` — menu lateral (preservado), seções da
  área do usuário e rótulos/formatação compartilhados.
- `client/src/lib/navegacao.ts` — itens do menu por estado da conta,
  destino pós-login (`/conta`) e âncoras antigas da landing única.
- `client/public/images/` — logo e imagens do site, servidas pelo próprio
  projeto.
- `client/src/lib/supabase.ts` + `client/src/lib/flui-data.ts` — cliente
  Supabase e camada de dados da conta (projetos, relatos, waitlist).
- `client/src/pages/Privacy.tsx` — Política de Privacidade (LGPD), em
  `/privacidade`.
- `supabase/schema.sql` — tabelas, regras de acesso (RLS) e grants; a
  mesma definição vive em `supabase/migrations/` para versionamento.
- `server/` — Express legado da lista de espera em arquivo JSON. O site
  **não usa mais** essas rotas (a waitlist grava direto no Supabase); o
  servidor fica apenas para rodar o build localmente com `pnpm start`.

## Variáveis de ambiente

| Variável | Uso |
|---|---|
| `VITE_SUPABASE_URL` | URL do projeto Supabase (pública) |
| `VITE_SUPABASE_ANON_KEY` | chave pública anon/publishable do Supabase |
| `RESEND_API_KEY` | (legado, opcional) e-mail de boas-vindas do servidor Express |
| `WAITLIST_FROM_EMAIL` | (legado, opcional) remetente desse e-mail |
| `PORT` | (opcional) porta do servidor Express legado |

Veja `.env.example`. Sem as variáveis do Supabase, a calculadora funciona
normalmente e as áreas de conta mostram um aviso de configuração pendente.
A chave pública pode ficar visível no site — quem protege os dados são as
regras de acesso (RLS). **Nunca** coloque a chave secreta (`service_role`)
nem a senha do banco no site, no Git ou em chat.

## Supabase (fase B): como ligar

1. **Banco:** no painel do Supabase, abra **SQL Editor → New query**, cole
   o conteúdo de `supabase/schema.sql` inteiro e clique em **Run**. Pode
   rodar de novo sem duplicar (tudo é idempotente). Isso cria `profiles`,
   `projects`, `reports` e `waitlist`, com RLS: cada pessoa só vê os
   próprios projetos/relatos, e a waitlist aceita cadastro sem expor a
   lista. A contagem pública usa a função `waitlist_count()` (só o número).
2. **Chaves públicas:** em **Project Settings → API**, copie a *Project
   URL* e a chave pública (*anon* / *publishable*).
3. **Vercel:** em **Settings → Environment Variables**, cadastre
   `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` (Production e Preview) e
   faça um novo deploy. Localmente, copie `.env.example` para `.env.local`.
4. **URLs de autenticação:** no Supabase, em **Authentication → URL
   Configuration**, defina *Site URL* como o domínio de produção da Vercel
   e adicione em *Redirect URLs* o domínio de produção e o padrão de
   previews da Vercel (ex.: `https://*-seu-time.vercel.app/**`), para os
   links de confirmação e recuperação de senha voltarem ao site certo.
5. **E-mail sem custo:** confirmação e recuperação usam o remetente padrão
   do Supabase, sem domínio próprio. Ele tem limite baixo de envios por
   hora e pode cair em spam — suficiente para o começo; domínio próprio
   com SMTP/Resend entra depois, quando houver receita.

## Deploy

O front é estático (`dist/public`, ver `vercel.json`, com rewrite de SPA
para rotas como `/privacidade`) e vai para a Vercel. Conta, projetos,
relatos e lista de espera falam direto com o Supabase — não é preciso
hospedar servidor próprio, e tudo cabe nos planos gratuitos.

## Conta, dados e LGPD

- Estimar é livre, sem conta. Login (e-mail e senha; Google depois) serve
  para o dashboard pessoal: projetos salvos em qualquer dispositivo e
  relatos privados — só o usuário e a FLUI veem os relatos dele.
- Na primeira entrada, projetos salvos no navegador na fase do perfil
  local são migrados para a conta, uma única vez.
- Cadastro e lista de espera exigem consentimento explícito, registrado
  com data. A página `/privacidade` explica coleta, uso e direitos.
- "Apagar meus dados" remove projetos, relatos e perfil e encerra a
  sessão. A remoção definitiva da conta de autenticação exige a chave
  secreta e é concluída manualmente no painel do Supabase
  (Authentication → Users) — por isso o site não promete exclusão total
  instantânea da conta de acesso.

## Calibração do motor

Taxas atuais (hipóteses): Economia R$ 35/h, Equilíbrio R$ 55/h,
Experiência R$ 90/h. Desde o engine v3 (`pricing-v3.0.0-beta`), o preço é
esforço (horas por etapa, com decupagem pelos minutos brutos e revisão como
fração do projeto) × taxa × prêmio de dificuldade/risco (índice 0–100 das
respostas, não linear, teto de +40%) × ajuste de cliente × urgência pela
carga horária (horas estimadas ÷ dias de prazo; até ~5,5h/dia sem adicional,
curva crescente depois e alerta de emergência/equipe acima de 14h/dia).
Prazo sugerido nunca gera urgência escondida — só mostra a carga saudável.
A calibração mira projetos difíceis, mas viáveis; o projeto extremo é só
teste de estresse. A calibração usa horas reais de vídeos, entrevistas com
editores e relatos de projetos. Mudança de parâmetro = nova versão do
modelo (`modeloVersao`/`configVersao` em cada estimativa) e atualização dos
casos dourados em `client/src/lib/pricing/engine.test.ts`.
