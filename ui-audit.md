# Auditoria de UI/UX — revisão solicitada

## Desktop 1280px

O hero atual reserva espaço visual suficiente na captura padrão, mas a margem entre o header e o título é pequena em relação ao peso do título e pode colidir em notebooks de menor altura. A composição do wizard usa a barra lateral preta com seis marcadores; o trilho está visualmente dependente de altura fixa e precisa ser amarrado aos seis pontos. A waitlist está organizada em duas colunas no desktop.

## Mobile 390px

A hero se adapta corretamente, porém a composição fica muito condensada. Na waitlist, o título de fundo “LISTA DE ESPERA DA FLUI” permanece na coluna esquerda enquanto o card “DE QUE LADO VOCÊ ESTÁ?” entra logo abaixo/sobre a mesma faixa preta, reduzindo a separação visual e a leitura. O wizard reduz bem, mas a escala e o espaçamento vertical precisam de uma folga mínima maior em telas estreitas.

## Escopo preservado

A identidade visual, a tipografia, a paleta, os textos e a estrutura de conteúdo devem permanecer sem alteração. As correções devem atuar somente em espaçamento, fluxo, dimensionamento e responsividade.

## Verificação pós-correção

Em 390px, a waitlist passou a empilhar o texto e o card em uma única coluna, com espaço vertical amplo entre os blocos; o card não invade mais o título de fundo. No wizard mobile, o trilho horizontal fica ancorado entre o primeiro e o último círculo. Em 1024px e 1280px, o hero mantém folga visível entre header e título, e o trilho lateral fica dimensionado pelo corpo dos seis marcadores. `pnpm check` e `pnpm build` passaram.
