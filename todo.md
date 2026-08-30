# Correção do motor de cálculo — FLUI Price Engine

- [x] Auditar o adapter atual e confirmar os pontos divergentes da fórmula fornecida.
- [x] Substituir integralmente `calcularOrcamento()` pelas constantes, validações, horas, complexidade, taxas, preços e urgência do prompt.
- [x] Atualizar os tipos de retorno para expor `horas`, `complexidade`, `taxaTypical`, `preco`, `urgencia` e `aviso` sem alterar os nomes dos parâmetros de entrada.
- [x] Ajustar a apresentação do resultado para consumir `result.preco.low`, `result.preco.typical` e `result.preco.high`, além da urgência retornada pelo motor.
- [x] Confirmar que o formulário “Relatar projeto” mantém campo numérico para valor cobrado/pago e campo opcional de observação.
- [x] Rodar os Testes A e B e registrar os números obtidos e os valores esperados: A = 55h / R$ 2.200 / R$ 4.263 / R$ 7.700; B = 13,5h / 13% / R$ 610 / R$ 610 / R$ 2.135.
- [x] Executar `pnpm check` e `pnpm build`.
- [ ] Salvar checkpoint final e entregar a correção.
