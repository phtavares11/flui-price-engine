# Auditoria do cálculo — 30/08/2026

O adapter atual em `client/src/lib/pricing-engine.ts` não replica a fórmula especificada. Ele usa bases monetárias próprias, multiplicador logarítmico de duração, adicionais fixos e arredondamento em blocos de R$ 50. A urgência também é aplicada por faixas fixas de 20%, 12% e 6%, em vez da compressão proporcional limitada a 50% da fórmula fornecida.

A assinatura de entrada já está alinhada ao contrato exigido: `categoria`, `duracaoMinutos`, `audio`, `motion`, `material` e `prazoDiasPedido`, com os unions internos corretos. A substituição deve preservar esses nomes e valores sem transformação.

O retorno atual é plano (`low`, `typical`, `high`, `urgencyPercent`), enquanto a implementação fornecida exige `horas`, `complexidade`, `taxaTypical`, `preco.low`, `preco.typical`, `preco.high`, `urgencia` e `aviso`. A UI precisa consumir o novo contrato sem duplicar a fórmula.

O formulário de “Relatar projeto” já possui campo numérico para valor cobrado/pago e campo opcional de observação; portanto, a revisão deve preservar essa parte.
