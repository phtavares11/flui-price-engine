# FLUI Price Engine — Direção de design

## Três abordagens consideradas

### Abordagem 1 — Editorial de Precisão
**Very Brief Intro:** Uma ferramenta de precificação com linguagem de revista de design: tipografia monumental, estrutura assimétrica e muito respiro. A interface transforma decisões técnicas em uma experiência clara, silenciosa e premium.

**Probability:** 0.06

### Abordagem 2 — Oficina Modular
**Very Brief Intro:** Uma estética de estúdio criativo baseada em blocos modulares, anotações e marcadores de processo. O sistema pareceria mais experimental, tátil e próximo de um caderno de produção.

**Probability:** 0.03

### Abordagem 3 — Sinal Elétrico
**Very Brief Intro:** Um produto tecnológico de alto contraste, com preto profundo, azul elétrico e pequenos sinais amarelos para orientar decisões. O movimento seria mais digital e energético, sem recorrer a neon ou brilho excessivo.

**Probability:** 0.08

## Abordagem escolhida — Editorial de Precisão

### Design Movement
Neo-modernismo editorial com referências do International Typographic Style, adaptado para uma ferramenta digital de produto. A composição usa tensão entre grandes blocos tipográficos, alinhamentos deslocados e superfícies utilitárias.

### Core Principles
1. **Clareza antes da ornamentação:** cada tela apresenta uma decisão ou uma conclusão, nunca um painel cheio de possibilidades.
2. **Escala editorial:** títulos grandes e números dominantes criam hierarquia antes dos componentes menores.
3. **Assimetria controlada:** os elementos se organizam por eixos laterais, faixas e módulos deslocados, evitando o visual de SaaS centralizado.
4. **Profundidade silenciosa:** sombras macias, bordas discretas e microanimações rápidas dão dimensão sem competir com o conteúdo.

### Color Philosophy
O cinza mineral `#D9D9D9` é a base neutra que representa o espaço aberto de um estúdio. O preto absoluto `#000000` dá autoridade aos títulos e à marca. O azul elétrico `#1554E8` é reservado para ação, progresso e decisão — não para decoração. O amarelo `#FFC800` funciona como sinal de atenção e calor humano, usado em pontos de espera e detalhes de status. A paleta deve parecer impressa sobre um material fosco, não emitida por uma interface futurista.

### Layout Paradigm
Composição em faixas verticais e colunas editoriais: navegação mínima no topo, hero com eixo deslocado para a esquerda, seções com número de índice, wizard em um trilho lateral de progresso e conteúdo em uma única decisão por vez. O resultado se apresenta como uma prancha de leitura com o número no centro e a faixa nas laterais.

### Signature Elements
- **Marcador FLUI:** monograma geométrico F/L feito de duas formas angulares, usado como símbolo sem texto.
- **Índices de seção:** pequenos números e rótulos monoespaciais que ancoram cada faixa da página.
- **Linha de progresso contínua:** um fio azul fino com nós circulares que acompanha as etapas e reforça a sensação de método.

### Interaction Philosophy
A interface deve responder como uma ferramenta física bem construída: seleção com confirmação imediata, cartões que sobem poucos pixels, avanço com transição lateral curta e mensagens de erro calmas. O usuário sempre entende onde está, o que acabou de escolher e qual é o próximo passo.

### Animation
Usar transições de 160–240ms com `cubic-bezier(0.23, 1, 0.32, 1)`. A troca de etapa combina `opacity` e `translateX` em uma distância curta. Cartões selecionados mudam cor e elevam levemente; a linha de progresso cresce com uma transição de transform. O processamento dura aproximadamente 1 segundo, com pontos discretos e sem simular inteligência artificial. Respeitar `prefers-reduced-motion` e remover deslocamentos não essenciais.

### Typography System
- **Display:** `Space Grotesk`, pesos 500–700, caixa alta em headlines, tracking entre -0.065em e -0.04em, line-height de 0.9–0.98.
- **Body:** `DM Sans`, pesos 400–600, frases curtas, line-height de 1.45–1.6.
- **Meta/números auxiliares:** `IBM Plex Mono`, pesos 500–600, para índices, progresso e etiquetas de dados.
- Números de resultado usam `Space Grotesk` em escala fluida, com peso 700 e alinhamento apertado.

### Brand Essence
**Posicionamento:** A FLUI é a calculadora transparente para quem precisa contratar ou cobrar por trabalho criativo sem adivinhar o preço. **Personalidade:** precisa, humana, independente.

### Brand Voice
Headlines são diretas e falam no imperativo suave. CTAs são curtos, verbos de ação e sem promessa exagerada. Microcopy explica o suficiente para reduzir ansiedade, sem jargão de edição ou precificação.

Exemplos:
- “Antes de negociar, entenda o tamanho do trabalho.”
- “Escolha o que muda o esforço. A FLUI organiza o resto.”

### Wordmark & Logo
O símbolo é um monograma abstrato formado por um traço vertical e duas barras diagonais que sugerem fluxo, corte e continuidade. Ele aparece dentro de um pequeno campo azul com cantos levemente arredondados; o wordmark “FLUI” usa Space Grotesk em caixa alta, com espaçamento compacto, nunca como logo genérico de texto.

### Signature Brand Color
**Azul FLUI `#1554E8`** — um azul de decisão, intenso o bastante para guiar a interface e sóbrio o bastante para permanecer editorial.

## Style Decisions

- Usar fundo mineral claro em toda a experiência principal; reservar superfícies brancas para cards e resultado.
- Manter o wizard como uma decisão por tela e uma progressão visual linear.
- Usar amarelo apenas como sinal de espera, status ou destaque pontual.
- Não usar gradientes, partículas, glassmorphism, brilho neon, excesso de cards ou estética de dashboard corporativo.
- Usar o símbolo geométrico FLUI desenhado em SVG como logo e favicon.
- A área de projetos salvos será uma visualização local demonstrativa no frontend estático; a arquitetura de dados será preparada para futura persistência real, sem inventar backend.
