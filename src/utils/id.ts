/** Gera um identificador único para novos registros (ex.: "lq3x9k2a-4f7d9c1b"). */
export function gerarId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
