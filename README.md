# FLUI — Calculadora de preços (Price Engine)

Calculadora que ajuda quem quer contratar edição de vídeo a entender quanto
um projeto deveria custar, com faixa por posicionamento profissional
(Economia / Equilíbrio / Experiência), horas estimadas por etapa e
explicação fator a fator. É a porta de entrada do marketplace de talentos
da FLUI.

**Estado atual:** motor de cálculo v2 (beta) para **YouTube longform**,
rodando 100% fora do Manus. Os parâmetros do motor são hipóteses em
calibração — a estimativa é uma referência, não um preço fixo.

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
  (`estimarPreco`), Biblioteca de Esforço (10 etapas), configuração
  versionada por categoria (`config/youtube-longform.ts`), explicação e
  testes com casos dourados.
- `client/src/pages/Home.tsx` — página e wizard (design editorial FLUI).
- `client/public/images/` — logo e imagens do site, servidas pelo próprio
  projeto.
- `server/` — Express mínimo com a lista de espera
  (`POST /api/waitlist`, `GET /api/waitlist/count`), persistindo em arquivo
  JSON local. **Solução provisória de MVP** (ver fase B abaixo).

## Variáveis de ambiente

| Variável | Uso |
|---|---|
| `RESEND_API_KEY` | (opcional) envio do e-mail de boas-vindas da waitlist via Resend |
| `WAITLIST_FROM_EMAIL` | (opcional) remetente do e-mail de boas-vindas |
| `PORT` | (opcional) porta do servidor Express |

Sem essas variáveis, o site e a calculadora funcionam normalmente; a
waitlist apenas não envia e-mail.

## Deploy

O front é estático (`dist/public`, ver `vercel.json`) e pode ir para a
Vercel ou qualquer hospedagem estática. **Atenção:** no deploy apenas
estático, as rotas `/api/waitlist` do Express não rodam — a lista de
espera só funciona onde o servidor Node estiver no ar.

## O que ainda não existe (fase B)

Login e inscrição reais ainda **não** funcionam: o "perfil" atual é local,
salvo apenas no navegador do visitante, e os relatos de projeto também
ficam no dispositivo. A fase B troca isso por Supabase (autenticação +
Postgres): conta de verdade, projetos vinculados ao usuário, waitlist e
relatos persistidos no banco, e API serverless no deploy. Isso depende da
criação do projeto Supabase pelo dono do produto — nenhuma credencial deve
ser commitada neste repositório.

## Calibração do motor

Taxas atuais (hipóteses): Economia R$ 35/h, Equilíbrio R$ 55/h,
Experiência R$ 90/h. A calibração usa horas reais de vídeos, entrevistas
com editores e relatos de projetos. Mudança de parâmetro = nova versão do
modelo (`modeloVersao`/`configVersao` em cada estimativa) e atualização dos
casos dourados em `client/src/lib/pricing/engine.test.ts`.
