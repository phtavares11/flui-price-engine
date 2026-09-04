# Revisão conjunta dos Pull Requests

## PR #1 — `refactor` / `pricing-engine.ts`

O PR está mergeable e passa em TypeScript/build isolado, mas não deve ser aprovado como está. Ele altera drasticamente `CATEGORIA_HORAS_POR_MIN` para institucional `[0.15, 0.25]` e YouTube `[0.2, 0.35]`, além de aplicar `FATOR_INICIANTE = 1.3` apenas ao preço LOW. A descrição não traz casos de teste nem evidência suficiente para justificar a redução.

A validação determinística encontrou uma quebra de invariância no Teste B: institucional, 5 minutos, áudio básico, motion nenhum, material organizado e prazo de 2 dias produz horas centrais `2`, LOW `R$ 104`, TYPICAL `R$ 80`, HIGH `R$ 280`, com urgência `0%`. Assim, o piso fica maior que o recomendado (`LOW > TYPICAL`), contradizendo a semântica da faixa exibida pela UI. No Teste A, a saída cai para `R$ 536 / R$ 798 / R$ 1.442`, contra `R$ 2.200 / R$ 4.263 / R$ 7.700` na base atual.

Recomendação: solicitar ajustes no PR #1. O fator de iniciante precisa ser aplicado de forma compatível com a ordenação da faixa, e os valores calibrados precisam vir acompanhados de testes e critérios de validação de mercado.

## PR #2 — `style` / `index.css`

O PR está mergeable, não altera conteúdo nem tipografia/paleta e passa em TypeScript/build isolado. Ele melhora o espaçamento do hero, torna o trilho vertical do wizard proporcional aos seis marcadores e força a waitlist para uma coluna no mobile. O `main` atual já contém overrides mais completos para esses mesmos problemas, portanto o PR é compatível, mas parte do efeito já está presente na versão publicada.

Recomendação: aprovar o PR #2. Se aplicado junto com o estado atual, deve ser validado visualmente uma vez após o merge para garantir que as declarações base não entrem em conflito com os overrides finais.

## Segurança da aplicação

Nenhum PR foi mesclado ou aplicado ao site durante esta revisão. A branch principal permanece em `34804bde`, com apenas os arquivos locais de auditoria criados nesta sessão.
