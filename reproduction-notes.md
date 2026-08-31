# Reprodução pública — 30/08/2026

A versão publicada em `https://flui-price-7n9vayk4.manus.space/` abriu corretamente com o título e a estrutura atualizados. O clique em “CALCULAR FAIXA” levou à seção da calculadora e exibiu o estado introdutório do wizard. Ainda não há evidência, neste ponto, de que o usuário esteja chegando ao resultado antigo; é necessário continuar a sequência de escolhas e observar o retorno exibido.

A reprodução pública confirmou que a seleção “YouTube padrão” avança para a etapa 2 e exibe os chips de duração. O estado do wizard está respondendo como esperado; o próximo passo é preencher 12 minutos e continuar pelas etapas restantes para observar o valor final publicado.

No Teste A, 12 minutos foram inseridos no campo exato e permaneceram no estado após a interação; o botão “CONTINUAR” avançou visualmente o fluxo. A reprodução pública continua consistente com o wizard corrigido.

Após selecionar “Moderado”, o fluxo avançou para “Motion Graphics” e os marcadores 01–04 ficaram azuis. Isso confirma que o bundle publicado está executando a sequência de escolhas, não apenas a tela inicial.

O Teste A chegou à etapa 6/06 com as cinco respostas anteriores mantidas. Como o caso esperado é “sem prazo”, a reprodução deve usar “Pular esta etapa” e então observar o resultado.

Teste A reproduzido na publicação atual: YouTube, 12 min, áudio moderado, motion simples, material organizado e sem prazo exibiu PONTO DE PARTIDA R$ 4.263, faixa de R$ 2.200 a R$ 7.700. O valor público está correto e corresponde à fórmula nova.

Teste B iniciado na publicação atual com sessão nova; a página abriu e o botão de cálculo levou novamente à introdução do wizard. A etapa de reprodução será concluída com Institucional, 5 minutos, áudio básico, motion nenhum, material organizado e prazo de 2 dias.

No Teste B, a sessão nova avançou da introdução para a etapa 1 e, após selecionar “Institucional / comercial”, chegou à etapa 2 de duração. O estado segue a sequência pública atual.

No Teste B, o campo exato manteve 5 minutos. A primeira tentativa de continuar permaneceu visualmente na etapa 2; após repetir a ação, o fluxo avançou. Isso indica que a captura de estado/tempo da interface pode exigir aguardar a transição visual antes da próxima interação, mas não altera o valor digitado.

O Teste B avançou para a etapa de motion após áudio básico. A sequência pública está entregando o estado esperado até aqui.

O Teste B chegou à etapa opcional de prazo após selecionar motion “Nenhum” e material “Organizado”; as cinco respostas foram preservadas.

Teste B reproduzido na publicação atual: Institucional, 5 min, áudio básico, motion nenhum, material organizado e prazo de 2 dias exibiu PONTO DE PARTIDA R$ 610, faixa de R$ 610 a R$ 2.135 e adicional de urgência de 13%. O prazo confortável é 2,7 dias conforme o motor.

A inspeção da sessão pública mostrou `localStorage["flui-projects"] = "[]"`, portanto não há projeto salvo antigo interferindo nesta sessão. O console não registrou erro durante o cálculo reproduzido. O bundle local atual não contém os marcadores da fórmula anterior e contém `TAXAS`, `CATEGORIA_HORAS_POR_MIN` e `compressaoLimitada` do motor novo. A tentativa de baixar o HTML público via curl expirou, mas o navegador carregou e executou a publicação normalmente.

Comparação determinística entre versões: no Teste A, o motor antigo retornava R$ 2.200 / R$ 2.700 / R$ 3.550, enquanto o atual retorna R$ 2.200 / R$ 4.263 / R$ 7.700. No Teste B, o motor antigo retornava R$ 1.950 / R$ 2.400 / R$ 3.150 com urgência fixa de 20%, enquanto o atual retorna R$ 610 / R$ 610 / R$ 2.135 com urgência calculada de 13%. Portanto, os valores não coincidem entre as duas versões; a publicação reproduzida está usando o motor atual.
