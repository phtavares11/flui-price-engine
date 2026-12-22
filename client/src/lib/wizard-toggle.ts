// Escolha única "desclicável": tocar na opção já selecionada limpa a
// seleção e volta ao estado "ainda não escolheu" (undefined), em vez de
// prender a pessoa numa resposta que ela quer desfazer.
export function toggleChoice<T>(selected: T | undefined, value: T): T | undefined {
  return selected === value ? undefined : value;
}

// Prazo: undefined = ainda não escolheu; null = sem prazo definido
// (escolha consciente, FLUI sugere); número = prazo informado.
export function toggleSemPrazo(
  prazoDias: number | null | undefined,
): number | null | undefined {
  return prazoDias === null ? undefined : null;
}
