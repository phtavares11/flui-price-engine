// Conteúdo aprovado pelo Paulo em 2027-01-01 (proposta-textos-home-calcular).
// Fonte única: a página visível (React) e o texto sem JavaScript
// (scripts/gerar-rotas-seo.mjs) leem daqui, para não divergirem.
// **negrito** é a única marcação inline.

export const CONTEUDO_HOME = [
  {
    "titulo": "O problema que a FLUI resolve",
    "blocos": [
      {
        "tipo": "paragrafo",
        "texto": "Contratar ou cobrar por um vídeo costuma começar com uma pergunta sem resposta clara: “quanto custa?”. De um lado, quem contrata não sabe se o valor pedido é justo. Do outro, quem edita não sabe se está cobrando pelo trabalho real ou só pelo tempo que o vídeo dura. Sem uma referência comum, a conversa vira negociação no escuro — e os dois lados saem com a sensação de que alguém perdeu."
      }
    ]
  },
  {
    "titulo": "Por que precificar um projeto digital é difícil",
    "blocos": [
      {
        "tipo": "paragrafo",
        "texto": "Dois vídeos com a mesma duração podem exigir trabalhos completamente diferentes. Um chega com roteiro pronto e material organizado; o outro exige construir a narrativa na edição, caçar imagens de apoio, criar animações do zero e refazer trechos em várias revisões. A duração é só a ponta visível: o preço mora no material bruto, na complexidade, no acabamento e no prazo. É por isso que tabela por minuto quase nunca acerta — ela mede o tamanho do vídeo, não o tamanho do trabalho."
      }
    ]
  },
  {
    "titulo": "Como a FLUI transforma escopo em esforço, e esforço em preço",
    "blocos": [
      {
        "tipo": "paragrafo",
        "texto": "A FLUI começa pelo escopo: formato, duração, estado do material, roteiro, motion, áudio, cor, revisões e prazo. Cada resposta vira horas estimadas por etapa de trabalho — organização, seleção, montagem, narrativa, imagens de apoio, motion, áudio, cor, revisões e entrega. Só depois as horas viram preço, pela taxa de referência do nível de experiência do editor, com dificuldade e urgência nomeadas no resultado. Escopo primeiro, esforço depois, preço por último: nessa ordem, cada número tem um porquê que dá para conferir."
      }
    ]
  },
  {
    "titulo": "Para quem a FLUI foi feita",
    "blocos": [
      {
        "tipo": "paragrafo",
        "texto": "Para quem contrata edição de vídeo e quer saber quanto pagar sem depender de achismo: criadores, canais, marcas e empresas. E para editores que querem uma referência honesta do próprio trabalho antes de passar um orçamento. Nesta primeira fase, a FLUI atende vídeos longos para YouTube e vídeos curtos para Reels, Shorts e TikTok — avulsos ou em pacote. A calculadora é gratuita e funciona sem login."
      }
    ]
  },
  {
    "titulo": "O que diferencia a metodologia FLUI",
    "blocos": [
      {
        "tipo": "paragrafo",
        "texto": "Uma calculadora comum multiplica minutos por um valor fixo. A FLUI estima o trabalho por etapa, reconhece quando um projeto é difícil — e mostra esse prêmio de dificuldade com nome e teto, sem esconder multiplicador — e transforma o prazo em carga horária: quantas horas por dia o profissional vai precisar trabalhar. Prazo saudável não vira desconto nem urgência escondida. E o resultado não é um número seco: é uma faixa com horas estimadas, dificuldade, carga diária e nível de confiança, para os dois lados negociarem enxergando a mesma conta."
      },
      {
        "tipo": "paragrafo",
        "texto": "**Preço justo dos dois lados.** A FLUI não foi feita para hipervalorizar o mercado de edição — nem para desvalorizá-lo. Inflar o valor para parecer premium prejudica quem contrata; achatar o valor para ganhar no volume prejudica quem edita. Por isso a conta parte do esforço real do projeto — horas por etapa, dificuldade e prazo — e aplica as mesmas regras para quem contrata e para quem cobra. As taxas de referência de hoje (R$ 35, R$ 55 e R$ 90 por hora, conforme a experiência) são hipóteses declaradas de um produto ainda em beta, que serão calibradas com projetos reais relatados por quem usa. Até lá, o resultado é uma estimativa orientativa para negociar com clareza — não um preço de mercado fechado, nem um valor imposto a ninguém."
      }
    ]
  }
];

export const CONTEUDO_CALCULAR = [
  {
    "titulo": "Da definição do projeto ao preço, em etapas",
    "blocos": [
      {
        "tipo": "paragrafo",
        "texto": "**1. Você define o projeto.** Formato (YouTube longo ou vídeos curtos), duração, estado do material, roteiro, imagens de apoio, motion, áudio, cor, revisões, tipo de cliente e prazo. São poucas perguntas, uma decisão por vez — e nenhuma exige login."
      },
      {
        "tipo": "paragrafo",
        "texto": "**2. A FLUI estima o esforço.** Cada resposta vira horas de trabalho por etapa: organização do material, seleção do bruto, montagem, construção da narrativa, busca de imagens, motion design, áudio, cor, revisões e entrega. É aqui que dois projetos de mesmo tamanho se separam: o esforço não mora só na duração."
      },
      {
        "tipo": "paragrafo",
        "texto": "**3. As horas viram faixa de preço.** As horas estimadas são multiplicadas pela taxa de referência de cada nível de experiência — iniciante R$ 35/hora, intermediário R$ 55/hora e experiente R$ 90/hora. Por isso o resultado mostra três valores: Economia, Equilíbrio e Experiência. Sobre essa base entram, sempre nomeados, o prêmio de dificuldade do projeto, o ajuste pelo tipo de cliente e o adicional de urgência, quando o prazo concentra o trabalho."
      },
      {
        "tipo": "paragrafo",
        "texto": "**4. Você lê o resultado completo.** Além da faixa de preço, a FLUI mostra as horas estimadas por etapa, a dificuldade do projeto, a carga horária diária que o prazo exige e o nível de confiança da estimativa. Se o escopo mudar, é só ajustar as respostas e recalcular."
      }
    ]
  },
  {
    "titulo": "Variáveis consideradas",
    "blocos": [
      {
        "tipo": "lista",
        "itens": [
          "**Formato e duração** — vídeo longo de YouTube ou vídeos curtos; minutos ou segundos do vídeo pronto, quantidade e cadência em pacotes.",
          "**Material bruto** — quanto material existe em relação ao vídeo final e o quanto ele está organizado. Material desorganizado custa horas de organização e seleção antes da primeira montagem.",
          "**Roteiro e narrativa** — quem constrói a história: roteiro pronto, tópicos ou narrativa construída na edição.",
          "**Imagens de apoio (b-roll)** — fornecidas, buscadas pelo editor ou desnecessárias.",
          "**Motion design** — animações simples ou elaboradas, e se já existe identidade visual pronta (organizada ou não) ou se ela precisa ser criada. Quem decide onde o motion entra é o editor, pelo ritmo do vídeo; a FLUI estima esse trabalho sem pedir que o contratante adivinhe a quantidade de animação.",
          "**Áudio e cor** — do ajuste básico ao tratamento completo e ao look elaborado.",
          "**Revisões** — quantas rodadas de ajuste estão inclusas no escopo.",
          "**Extras** — legendas, thumbnail, cortes verticais e outros itens que fazem parte do projeto.",
          "**Tipo de cliente e uso** — criador começando, canal estabelecido ou empresa/comercial, com ajuste nomeado e com teto.",
          "**Prazo** — convertido em carga horária diária; é ele que define se existe urgência (ver abaixo).",
          "**Experiência do editor** — não muda as horas estimadas nesta fase; muda a taxa de referência aplicada a elas."
        ]
      }
    ]
  },
  {
    "titulo": "Como o tempo influencia o preço",
    "blocos": [
      {
        "tipo": "paragrafo",
        "texto": "O tempo influencia o preço de duas formas diferentes, e a FLUI separa as duas."
      },
      {
        "tipo": "paragrafo",
        "texto": "A primeira é o **tempo de trabalho**: as horas que o projeto exige. Um vídeo de 20 minutos com material organizado, roteiro em tópicos, imagens fornecidas e motion simples pede cerca de 9,5 horas de edição; outro vídeo dos mesmos 20 minutos, com material desorganizado em grande volume, narrativa construída na edição, imagens buscadas pelo editor, motion elaborado e acabamento completo, passa de 30 horas. Mesma duração, trabalhos diferentes — preços diferentes, e com razão. Os dois cenários estão nos exemplos abaixo, gerados pelo motor."
      },
      {
        "tipo": "paragrafo",
        "texto": "A segunda é o **tempo de prazo**: em quantos dias esse trabalho precisa caber. É ele que pode virar urgência — assunto da próxima parte."
      }
    ]
  },
  {
    "titulo": "Urgência: quando o prazo pesa no preço",
    "blocos": [
      {
        "tipo": "paragrafo",
        "texto": "Urgência na FLUI não é um percentual fixo por “prazo curto”. Ela nasce da **carga horária diária**: as horas estimadas do projeto divididas pelos dias do prazo informado. É a resposta para “quantas horas por dia o profissional vai precisar trabalhar para entregar isso?”."
      },
      {
        "tipo": "lista",
        "itens": [
          "**Até 5,5 horas por dia: ritmo saudável, adicional zero.** O prazo cabe numa jornada de edição normal, com respiro para briefing, revisões e entrega.",
          "**Acima de 5,5 horas por dia: a carga fica apertada** e o adicional de urgência começa a crescer junto com ela, de forma gradual — por exemplo, cerca de +8% a 7 horas/dia e +16% a 8 horas/dia. Comprimir o prazo significa noites, fins de semana ou deixar outros projetos de lado; o adicional nomeia esse custo em vez de escondê-lo.",
          "**Acima de 8 horas por dia: urgente de verdade.** O adicional acelera — cerca de +45% a 11 horas/dia e +80% a 14 horas/dia.",
          "**Acima de 14 horas por dia: emergência ou equipe.** A FLUI avisa que, pelas premissas da estimativa, tende a não caber para uma pessoa só sem perda de qualidade. É uma leitura de risco, não uma garantia sobre a execução: o caminho honesto aí é negociar prazo, escopo ou equipe — não só pagar mais caro pelo mesmo impossível.",
          "**Teto:** o adicional de urgência nunca passa de +200% (o preço triplica, no máximo, por urgência), por mais comprimido que o prazo seja. Acima disso, a FLUI prefere alertar a fingir precisão."
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": "Duas regras protegem os dois lados. **Prazo folgado não gera desconto:** trabalho é trabalho, com ou sem pressa — quem entrega em 30 dias um projeto de 8 horas não trabalhou menos por isso. E **prazo saudável não esconde urgência:** se a carga cabe no ritmo normal, o adicional é zero e o resultado diz isso."
      },
      {
        "tipo": "paragrafo",
        "texto": "**E quem não tem prazo definido?** Não é punido por isso. A FLUI sugere um prazo saudável a partir do escopo — as âncoras são 5, 10 ou 14 dias corridos para vídeo longo fácil, médio ou difícil, e 3, 5 ou 14 dias para vídeo curto simples, elaborado ou complexo, podendo subir conforme duração, esforço total, tamanho do pacote e cadência de entrega. O prazo sugerido nunca gera adicional de urgência: ele só mostra a carga saudável correspondente. Se você informar um prazo menor que o sugerido, aí sim a carga é recalculada e a urgência aparece nomeada no resultado."
      }
    ]
  },
  {
    "titulo": "Como interpretar o resultado",
    "blocos": [
      {
        "tipo": "paragrafo",
        "texto": "O valor central, **Equilíbrio**, é a referência para um editor intermediário. **Economia** e **Experiência** mostram a mesma conta com as taxas de iniciante e de experiente. Use a faixa como ponto de partida de uma conversa informada: ela diz quanto aquele escopo tende a custar, não quanto um profissional específico é obrigado a cobrar — cada editor tem seu custo, sua agenda e seu posicionamento."
      },
      {
        "tipo": "paragrafo",
        "texto": "Junto do preço, leia as **horas estimadas** (o tamanho real do trabalho), a **dificuldade** (e o prêmio de risco nomeado, quando existe), a **carga horária diária** (se o prazo é saudável ou apertado) e a **confiança** da estimativa."
      },
      {
        "tipo": "paragrafo",
        "texto": "As limitações, com honestidade: a FLUI está em **beta**. As taxas e as horas por etapa são hipóteses calibradas com a experiência de edição e ajustadas conforme projetos reais são relatados — ainda não são uma tabela oficial de mercado. A estimativa pressupõe as respostas que você deu; se o material chegar diferente do descrito, ou o escopo crescer no caminho, o valor justo muda junto. E a FLUI estima o preço da edição: filmagem, roteiro contratado à parte, direitos de uso de imagem e estratégia de publicação não estão escondidos dentro desse número."
      },
      {
        "tipo": "paragrafo",
        "texto": "**Uma nota sobre imparcialidade:** esta faixa não tenta empurrar o mercado para cima nem para baixo. Se o valor parecer alto, confira as horas por etapa antes de concluir que é exagero; se parecer baixo, confira se o escopo descrito é mesmo tudo o que o projeto pede. A FLUI aplica a mesma conta para quem contrata e para quem cobra, a partir do esforço estimado — sem inflar para parecer premium e sem achatar para parecer barato. As taxas de R$ 35, R$ 55 e R$ 90 por hora são hipóteses declaradas desta fase beta e serão calibradas conforme projetos reais forem relatados; por isso o resultado é uma estimativa orientativa para negociar, não uma tabela oficial de preços do mercado."
      }
    ]
  },
  {
    "titulo": "O que a confiança mede — e o que ela não promete",
    "blocos": [
      {
        "tipo": "paragrafo",
        "texto": "Junto do resultado, a FLUI mostra um **nível de confiança** da estimativa: alta, média ou baixa, com uma pontuação e os motivos quando algo reduz essa confiança. Ela mede **o quanto o escopo informado permite estimar com segurança** — não mede a qualidade do editor, não é uma nota do projeto e não transforma a estimativa em garantia."
      },
      {
        "tipo": "paragrafo",
        "texto": "A confiança **cai** quando o projeto tem mais incerteza embutida:"
      },
      {
        "tipo": "lista",
        "itens": [
          "volume de material bruto não informado (“não sei quanto material tem”) — sem isso, a seleção vira chute;",
          "vídeo muito longo, acima de 30 minutos, e principalmente acima de 60 — projetos assim costumam ser orçados por pacote, e a estimativa vira referência inicial;",
          "etapa elaborada no escopo — motion elaborado, áudio completo ou look de cor elaborado variam mais de projeto para projeto;",
          "material desorganizado e sem roteiro ao mesmo tempo — a narrativa ainda vai nascer na edição, e isso é difícil de prever;",
          "nos vídeos curtos: material desorganizado, editor tendo que encontrar os melhores momentos e os ganchos num corte, lote grande sem série ou template definido e duração média acima de 90 segundos."
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": "A confiança **sobe** — fica alta — quando o escopo está bem definido: material organizado ou parcialmente organizado, roteiro ou estrutura claros, volume de material conhecido, etapas dentro do padrão e duração na faixa comum. Na prática, responder com precisão ao que você já sabe é o que mais ajuda a estimativa."
      },
      {
        "tipo": "paragrafo",
        "texto": "A confiança também muda a **largura da faixa de horas**: com confiança alta, a faixa ao redor das horas centrais é mais estreita; com confiança média ou baixa, ela abre — porque a FLUI prefere mostrar a incerteza a fingir um número exato. Se a confiança vier baixa, o resultado avisa e recomenda um briefing mais detalhado ou orçamento manual antes de fechar."
      },
      {
        "tipo": "paragrafo",
        "texto": "E o limite, com a mesma honestidade: **confiança alta não é garantia de preço fechado.** Ela diz que, para o escopo descrito, a estimativa está bem fundamentada nas hipóteses atuais do motor — que ainda está em beta e sendo calibrado com projetos reais. Se o material chegar diferente do descrito ou o escopo crescer, o valor justo muda, com qualquer nível de confiança."
      }
    ]
  }
];

export const EXEMPLOS_INTRO = "Exemplos gerados pelo motor atual da FLUI (`pricing-v3.1.0-beta`), rodados de verdade em 2027-01-01 com as entradas completas registradas abaixo — nenhum número de memória. São estimativas orientativas de projetos hipotéticos; o seu projeto pode custar mais ou menos conforme o escopo. Valores no Equilíbrio (editor intermediário), com Economia e Experiência ao lado.";

export const EXEMPLOS = [
  {
    "blocos": [
      {
        "tipo": "paragrafo",
        "texto": "Entradas: YouTube longo, 12 min; material parcialmente organizado; material bruto de 3× a 8× a duração final; roteiro em tópicos; imagens de apoio fornecidas; motion simples; áudio moderado; cor simples; 2 revisões; cliente canal estabelecido; sem prazo informado; sem extras. Saída do motor: 7,7 horas centrais (faixa de 6,5 a 9,6h); R$ 300 / **R$ 470** / R$ 770; prazo sugerido de 10 dias, carga de 0,8h/dia, sem urgência; dificuldade baixa (30/100, prêmio de cerca de +2%); confiança alta (100/100). É o retrato do vídeo de rotina de um canal que já publica toda semana."
      }
    ],
    "titulo": "1. Vídeo típico de canal — 12 minutos, R$ 470."
  },
  {
    "blocos": [
      {
        "tipo": "paragrafo",
        "texto": "Entradas: exatamente as do exemplo 1, com prazo informado de 1 dia. Saída do motor: as mesmas 7,7 horas (faixa de 6,5 a 9,6h); R$ 340 / **R$ 530** / R$ 870; carga de 7,7h/dia, nível apertado, adicional de urgência de cerca de +13%; dificuldade baixa (30/100); confiança alta (100/100). O trabalho não mudou; o prazo, sim — e é a carga diária que explica os R$ 60 a mais."
      }
    ],
    "titulo": "2. O mesmo vídeo, com pressa — R$ 530."
  },
  {
    "blocos": [
      {
        "tipo": "paragrafo",
        "texto": "Entradas: YouTube longo, 20 min; material desorganizado; material bruto acima de 8× a duração final; sem roteiro, narrativa construída na edição; imagens buscadas pelo editor; motion elaborado; áudio completo; cor com look elaborado; 3 revisões; cliente empresa/comercial; prazo informado de 7 dias; extra de legendas. Saída do motor: 32,0 horas centrais (faixa de 27,2 a 40,0h); R$ 1.850 / **R$ 2.950** / R$ 4.800; carga de 4,6h/dia, ritmo saudável, sem adicional de urgência; dificuldade alta (84/100, prêmio de risco de cerca de +33%); confiança alta (80/100, com os motivos “etapa elaborada” e “material desorganizado e sem roteiro” registrados). Não é o vídeo mais longo da lista — é o que mais exige. E repare: mesmo difícil, com prazo de 7 dias ele não paga urgência, porque a carga cabe no ritmo saudável."
      },
      {
        "tipo": "paragrafo",
        "texto": "Para comparar com a mesma duração: um vídeo de 20 minutos com material organizado, bruto até 3×, roteiro em tópicos, imagens fornecidas, motion simples, áudio moderado, cor simples, 2 revisões e cliente canal estabelecido, sem prazo informado, sai do motor com 9,5 horas e R$ 570 no Equilíbrio (confiança alta, 100/100). Mesmos 20 minutos; 9,5h contra 32,0h de trabalho."
      }
    ],
    "titulo": "3. Projeto difícil viável — 20 minutos, R$ 2.950."
  },
  {
    "blocos": [
      {
        "tipo": "paragrafo",
        "texto": "Entradas: vídeo curto original, 1 vídeo de 45s; material parcialmente organizado; estrutura a partir de tópicos; legenda animada; imagens de apoio fornecidas; motion simples; áudio moderado; cor simples; 2 revisões; cliente canal estabelecido; entrega avulsa; sem prazo informado; sem extras. Saída do motor: 2,9 horas centrais (faixa de 2,5 a 3,6h); R$ 110 / **R$ 180** / R$ 290; prazo sugerido de 5 dias, carga de 0,6h/dia, sem urgência; dificuldade baixa (33/100, prêmio de cerca de +3%); confiança alta (100/100). Um vídeo de menos de um minuto que leva uma tarde de trabalho bem feita."
      }
    ],
    "titulo": "4. Vídeo curto avulso — 45 segundos, R$ 180."
  },
  {
    "blocos": [
      {
        "tipo": "paragrafo",
        "texto": "Entradas: as do exemplo 4, com 12 vídeos de 45s, entrega de uma vez, sem prazo informado — mudando só o quanto os vídeos se parecem. Saída do motor, conforme o reaproveitamento:"
      },
      {
        "tipo": "lista",
        "itens": [
          "**Mesmo formato reaproveitado (template):** 17,8 horas (1,48h/vídeo); R$ 700 / **R$ 1.110** / R$ 1.810 (R$ 93/vídeo no Equilíbrio); prazo sugerido de 8 dias.",
          "**Série parecida:** 21,9 horas (1,82h/vídeo); R$ 870 / **R$ 1.360** / R$ 2.200 (R$ 113/vídeo); prazo sugerido de 10 dias.",
          "**Doze independentes, cada um com sua cara:** 26,2 horas (2,19h/vídeo); R$ 1.040 / **R$ 1.630** / R$ 2.650 (R$ 136/vídeo); prazo sugerido de 11 dias."
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": "Nos três casos: dificuldade baixa (33/100), confiança alta (100/100) e nenhuma urgência. A identidade e as animações são criadas uma vez e reaproveitadas por componente, sem fingir que corte, áudio e revisão deixam de custar. Pacote não é só multiplicar o avulso — nem dividir por doze."
      }
    ],
    "titulo": "5. Pacote de 12 vídeos curtos — R$ 1.110 a R$ 1.630."
  }
];

export const EXEMPLOS_NOTA = "**Como conferir:** os cenários 1, 2, 3, 4 e o pacote em template são casos dourados travados em teste (`client/src/lib/pricing/engine.test.ts` — “típico de canal”, “urgente”, “difícil viável”, “típico avulso”, “pacote de 12 típicos”); o pacote em série e o independente têm as horas travadas no teste de reaproveitamento por componente. Todos os valores acima, incluindo a comparação de 20 minutos organizado, foram reproduzidos em 2027-01-01 chamando `estimarPreco` do motor `pricing-v3.1.0-beta` com as entradas registradas — script de reprodução ao lado desta proposta (`reproduzir-exemplos-proposta.ts`) e suíte do motor verde (39/39 testes). Na implementação, esses exemplos entram também como teste, para nenhum número publicado divergir do motor.";

export const FAQ_GRUPOS = [
  {
    "titulo": "Começando",
    "perguntas": [
      {
        "pergunta": "A FLUI cobra pelo cálculo? Precisa de login?",
        "resposta": "Não e não. A calculadora é gratuita e funciona sem conta. Login só serve para salvar projetos e enviar relatos, se você quiser."
      },
      {
        "pergunta": "O valor calculado é o preço que devo cobrar ou pagar?",
        "resposta": "É uma referência orientativa, não uma tabela obrigatória. Ela mostra quanto aquele escopo tende a custar com base nas horas estimadas e nas taxas de referência. O preço final é combinado entre quem contrata e quem edita — a FLUI existe para essa conversa começar com os dois lados enxergando a mesma conta."
      },
      {
        "pergunta": "Por que três valores: Economia, Equilíbrio e Experiência?",
        "resposta": "Porque a mesma quantidade de trabalho vale diferente conforme a experiência de quem executa. As horas estimadas são as mesmas; o que muda é a taxa de referência: R$ 35/hora para iniciante, R$ 55/hora para intermediário e R$ 90/hora para experiente. O Equilíbrio é o valor central de referência."
      },
      {
        "pergunta": "Para quem a FLUI foi feita?",
        "resposta": "Para quem contrata edição de vídeo e quer saber quanto pagar sem depender de achismo — criadores, canais, marcas e empresas — e para editores que querem uma referência honesta do próprio trabalho antes de passar um orçamento. Nesta fase, atende vídeos longos para YouTube e vídeos curtos para Reels, Shorts e TikTok, avulsos ou em pacote."
      },
      {
        "pergunta": "A FLUI edita o vídeo ou contrata o editor para mim?",
        "resposta": "Nesta fase, a FLUI estima o preço e organiza a referência dos dois lados. A contratação direta pela plataforma é a próxima etapa — quem quiser ser avisado pode entrar na lista de espera na página inicial."
      },
    ]
  },
  {
    "titulo": "Preço e escopo",
    "perguntas": [
      {
        "pergunta": "Dois vídeos de 20 minutos podem custar valores bem diferentes?",
        "resposta": "Podem, e normalmente custam. Duração é só uma variável: material desorganizado, narrativa construída na edição, motion elaborado, acabamento completo e mais revisões podem multiplicar as horas de trabalho do mesmo tamanho de vídeo. Nos exemplos do motor, 20 minutos organizado pede cerca de 9,5 horas; o mesmo tamanho, difícil e desorganizado, passa de 30."
      },
      {
        "pergunta": "Material desorganizado encarece mesmo?",
        "resposta": "Sim. Antes da primeira montagem, alguém precisa organizar pastas, renomear, assistir e selecionar o que presta. Esse tempo é trabalho real e entra nas etapas de organização e seleção — quanto maior o volume bruto em relação ao vídeo final, maior esse custo."
      },
      {
        "pergunta": "Ter roteiro pronto barateia?",
        "resposta": "Ajuda, porque a narrativa já vem decidida e a edição executa. Sem roteiro, o editor constrói a história na montagem, testando ordens e cortes — mais horas e mais incerteza, o que também aparece na confiança da estimativa."
      },
      {
        "pergunta": "As revisões estão inclusas no valor?",
        "resposta": "As rodadas que você informa no escopo, sim: elas viram horas estimadas de revisão. Rodada extra pedida depois é escopo novo — recalcule ou combine o adicional antes, para ninguém trabalhar de graça nem pagar surpresa."
      },
      {
        "pergunta": "Legenda, thumbnail e cortes verticais entram na conta?",
        "resposta": "Entram quando você marca esses extras no escopo. Se não marcar, não estão escondidos no número. Filmagem, roteiro contratado à parte e estratégia de publicação também não estão dentro desta estimativa: ela é o preço da edição."
      },
      {
        "pergunta": "A estimativa vale para comercial e publicidade?",
        "resposta": "O tipo de cliente empresa/comercial já ajusta a referência, mas direitos de uso, veiculação e exclusividade de campanhas não estão dentro desta conta. Para publicidade, trate o valor como o custo da edição e negocie os direitos à parte."
      },
      {
        "pergunta": "O resultado pareceu alto. Ou baixo. E agora?",
        "resposta": "Confira as horas por etapa antes de concluir: se parecer alto, veja onde o trabalho está concentrado; se parecer baixo, confira se o escopo descrito é mesmo tudo o que o projeto pede. A FLUI não tenta empurrar o mercado para cima nem para baixo — a mesma conta vale para quem contrata e para quem cobra."
      },
    ]
  },
  {
    "titulo": "Prazo, urgência e confiança",
    "perguntas": [
      {
        "pergunta": "Prazo curto sempre encarece? E prazo folgado dá desconto?",
        "resposta": "Prazo curto só encarece quando concentra muitas horas por dia: a FLUI divide as horas estimadas pelos dias do prazo e mostra essa carga. Até 5,5 horas/dia, ritmo saudável e adicional zero; acima disso, o adicional de urgência cresce junto com a carga, com teto de +200%. Prazo folgado não dá desconto: o trabalho continua o mesmo."
      },
      {
        "pergunta": "Não tenho prazo definido. Sou punido por isso?",
        "resposta": "Não. A FLUI sugere um prazo saudável a partir do escopo — âncoras de 5, 10 ou 14 dias para vídeo longo e 3, 5 ou 14 para curto, podendo subir com duração, esforço e pacote — sem gerar urgência escondida. Se você informar um prazo menor, a carga é recalculada e a urgência aparece nomeada."
      },
      {
        "pergunta": "O que acontece acima de 14 horas por dia?",
        "resposta": "A FLUI avisa que, pelas premissas da estimativa, tende a não caber para uma pessoa só sem perda de qualidade: emergência ou equipe. É uma leitura de risco, não uma garantia — o caminho honesto aí é negociar prazo, escopo ou equipe, não só pagar mais caro pelo mesmo impossível."
      },
      {
        "pergunta": "O que significa a confiança alta, média ou baixa do resultado?",
        "resposta": "Ela mede o quanto o escopo informado permite estimar com segurança. Cai quando há incerteza embutida — volume de material não informado, vídeo muito longo, etapa elaborada, material desorganizado sem roteiro — e fica alta quando o escopo está bem definido. Confiança menor também abre a faixa de horas, para mostrar a incerteza em vez de fingir exatidão."
      },
      {
        "pergunta": "Confiança alta é garantia de preço fechado?",
        "resposta": "Não. Ela diz que, para o escopo descrito, a estimativa está bem fundamentada nas hipóteses atuais do motor, que ainda está em beta. Se o material chegar diferente do descrito ou o escopo crescer, o valor justo muda junto, com qualquer nível de confiança."
      },
    ]
  },
  {
    "titulo": "Vídeos curtos, pacotes e motion",
    "perguntas": [
      {
        "pergunta": "Por que um vídeo de 45 segundos pode custar R$ 180?",
        "resposta": "Porque duração não é trabalho: selecionar os melhores momentos, montar com ritmo, legenda animada, motion, áudio, cor e revisões de um curto bem feito levam cerca de 2,9 horas no exemplo do motor. Um minuto de vídeo pronto pode ser uma tarde de edição."
      },
      {
        "pergunta": "Pacote de 12 curtos é só multiplicar o avulso por 12?",
        "resposta": "Não — nem dividir por doze. A identidade e as animações são criadas uma vez e reaproveitadas por componente: motion reaproveita mais; corte, áudio e revisão continuam custando em cada vídeo. Por isso o pacote de 12 do exemplo vai de cerca de R$ 1.110 com formato reaproveitado a R$ 1.630 com vídeos independentes."
      },
      {
        "pergunta": "Já tenho identidade visual pronta. Isso barateia?",
        "resposta": "Barateia a abertura do motion: identidade pronta e organizada custa só a adaptação. Pronta mas desorganizada custa o tempo de organizar arquivos, fontes e referências — às vezes mais que criar com escopo controlado. Sem identidade, a criação entra uma vez e, em pacote, se divide pelos vídeos."
      },
      {
        "pergunta": "Quem decide quanto motion o vídeo vai ter?",
        "resposta": "O editor, pelo ritmo e pela retenção do vídeo — não é o contratante que adivinha a quantidade de animação. Na calculadora, você informa só a preferência geral de estilo, e a FLUI traduz isso em trabalho estimado de motion."
      },
    ]
  },
  {
    "titulo": "Conta, projetos e relatos",
    "perguntas": [
      {
        "pergunta": "Posso usar a estimativa sendo editor, para montar meu orçamento?",
        "resposta": "Pode — é um dos usos principais. Responda pelo escopo que o cliente pediu, confira as horas por etapa e use a faixa como base do seu orçamento, ajustando pela sua experiência e pelos seus custos."
      },
      {
        "pergunta": "Preciso de conta para salvar um projeto?",
        "resposta": "Sim: salvar projetos e enviar relatos ficam na sua conta, para você reabrir depois em qualquer dispositivo. Calcular continua livre, sem login, e suas respostas da calculadora não são enviadas para servidor nenhum só por calcular."
      },
      {
        "pergunta": "Para que servem os relatos de projetos reais?",
        "resposta": "Para calibrar o motor. As taxas e horas de hoje são hipóteses declaradas de um produto em beta; relatos de preço real e horas reais, sempre de forma agregada e sem publicar seu nome, são o que permite corrigir a estimativa com o tempo — sem hipervalorizar nem desvalorizar o mercado."
      },
      {
        "pergunta": "E se o projeto mudar depois da estimativa?",
        "resposta": "Recalcule com o novo escopo. Material que chega diferente do descrito, novas rodadas de revisão ou extras pedidos no caminho mudam as horas — e o preço justo acompanha."
      },
    ]
  },
];

export const FAQ_FLUI = FAQ_GRUPOS.flatMap((grupo) => grupo.perguntas);

