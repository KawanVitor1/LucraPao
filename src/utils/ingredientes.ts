import type { Ingrediente } from '../types';

// Palavras que não ajudam a diferenciar ingredientes ("farinha de trigo" = "farinha trigo").
const PALAVRAS_IGNORADAS = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'com']);

/**
 * Transforma o nome numa "chave" para comparar ingredientes: sem acento, maiúsculas, pontuação,
 * palavras de ligação ou plural. "Açúcar", "acucar " e "ACUCAR" geram a mesma chave, assim como "Ovo" e "Ovos".
 */
export function chaveDeComparacao(nome: string): string {
  return nome
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((palavra) => palavra && !PALAVRAS_IGNORADAS.has(palavra))
    .map((palavra) => (palavra.length > 3 && palavra.endsWith('s') ? palavra.slice(0, -1) : palavra))
    .join(' ');
}

// Distância de Levenshtein: quantas letras precisam mudar para um texto virar o outro.
function distancia(a: string, b: string): number {
  const anterior = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let diagonal = anterior[0];
    anterior[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const guardado = anterior[j];
      anterior[j] = Math.min(
        anterior[j] + 1,
        anterior[j - 1] + 1,
        diagonal + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
      diagonal = guardado;
    }
  }
  return anterior[b.length];
}

/**
 * Procura um ingrediente já cadastrado com nome igual ou muito parecido (inclui erro de digitação de 1 letra).
 * Nomes curtos (menos de 4 letras) só são considerados iguais se a chave for idêntica, para "sal" e "sol" não se confundirem.
 */
export function encontrarIngredienteSemelhante(
  nome: string,
  existentes: Ingrediente[]
): Ingrediente | null {
  const chave = chaveDeComparacao(nome);
  if (!chave) return null;

  for (const ingrediente of existentes) {
    const outra = chaveDeComparacao(ingrediente.nome);
    if (outra === chave) return ingrediente;
    if (chave.length >= 4 && outra.length >= 4 && distancia(chave, outra) <= 1) return ingrediente;
  }
  return null;
}

/** Arruma o nome digitado: tira espaços sobrando e coloca a primeira letra em maiúscula. */
export function limparNomeIngrediente(nome: string): string {
  const limpo = nome.trim().replace(/\s+/g, ' ');
  return limpo.charAt(0).toUpperCase() + limpo.slice(1);
}
