# Recalibração provisória do motor — FLUI Price Engine

- [x] Revisar as premissas e separar o que é ajuste provisório do que depende de dados reais.
- [x] Aplicar a interpolação do fator de horas do iniciante ao TYPICAL e manter a ordem LOW ≤ TYPICAL ≤ HIGH.
- [x] Preservar a assinatura, os tipos, a urgência e os rótulos atuais da interface.
- [x] Documentar que Institucional e Autoral ainda precisam de validação com dados independentes.
- [x] Executar casos A/B e uma varredura de invariantes em 324 combinações válidas.
- [x] Rodar `pnpm check` e `pnpm build`.
- [ ] Verificar visualmente o resultado e salvar checkpoint.
- [ ] Entregar a recalibração deixando claro que é provisória.
