import type { UnidadeMedida } from '../types';

// Cada unidade pertence a uma "dimensão" (massa, volume ou contagem). Só se converte dentro da mesma
// dimensão: kg <-> g e L <-> ml. Nunca entre dimensões diferentes (ex.: kg para litros), porque isso
// depende da densidade do ingrediente, e nunca de/para "unidade", que não tem relação com peso ou volume.
type Dimensao = 'massa' | 'volume' | 'contagem';

interface InfoUnidade {
  dimensao: Dimensao;
  fator: number; // quantas unidades-base cabem em 1 desta unidade (base: g, ml, un)
  rotulo: string;
  nome: string;
}

const UNIDADES: Record<UnidadeMedida, InfoUnidade> = {
  kg: { dimensao: 'massa', fator: 1000, rotulo: 'kg', nome: 'Quilograma' },
  g: { dimensao: 'massa', fator: 1, rotulo: 'g', nome: 'Grama' },
  l: { dimensao: 'volume', fator: 1000, rotulo: 'L', nome: 'Litro' },
  ml: { dimensao: 'volume', fator: 1, rotulo: 'ml', nome: 'Mililitro' },
  unidade: { dimensao: 'contagem', fator: 1, rotulo: 'un', nome: 'Unidade' },
};

export const TODAS_UNIDADES: UnidadeMedida[] = ['kg', 'g', 'l', 'ml', 'unidade'];

/** Texto curto para mostrar na tela: kg, g, L, ml, un. */
export function rotuloUnidade(unidade: UnidadeMedida): string {
  return UNIDADES[unidade].rotulo;
}

export function nomeUnidade(unidade: UnidadeMedida): string {
  return UNIDADES[unidade].nome;
}

/** Unidades que podem ser usadas no lugar da informada (a própria e as da mesma dimensão). */
export function unidadesCompativeis(unidade: UnidadeMedida): UnidadeMedida[] {
  const dimensao = UNIDADES[unidade].dimensao;
  return TODAS_UNIDADES.filter((u) => UNIDADES[u].dimensao === dimensao);
}

function arredondar(valor: number): number {
  // Evita ruído de ponto flutuante (ex.: 0.3 * 1000 = 300.00000000000006).
  return Math.round(valor * 1e6) / 1e6;
}

/**
 * Converte uma quantidade entre unidades. Devolve null se forem de dimensões diferentes.
 * Ex.: converterQuantidade(300, 'g', 'kg') => 0.3 | converterQuantidade(1, 'kg', 'ml') => null
 */
export function converterQuantidade(
  valor: number,
  de: UnidadeMedida,
  para: UnidadeMedida
): number | null {
  if (de === para) return valor;
  const origem = UNIDADES[de];
  const destino = UNIDADES[para];
  if (origem.dimensao !== destino.dimensao) return null;
  return arredondar((valor * origem.fator) / destino.fator);
}

/** Lê o texto digitado ("0,5", "1.5", "300"). Devolve null se estiver vazio ou inválido. */
export function lerQuantidade(texto: string): number | null {
  const limpo = texto.trim().replace(',', '.');
  if (limpo === '' || limpo === '.') return null;
  if (!/^\d*\.?\d*$/.test(limpo)) return null;
  const numero = Number(limpo);
  return Number.isFinite(numero) ? numero : null;
}

/** Deixa só o que faz sentido num campo de quantidade: dígitos e no máximo um separador decimal. */
export function filtrarEntradaNumerica(texto: string): string {
  const somenteValidos = texto.replace(/[^0-9.,]/g, '');
  const posicao = somenteValidos.search(/[.,]/);
  if (posicao === -1) return somenteValidos;
  const inteira = somenteValidos.slice(0, posicao);
  const decimais = somenteValidos.slice(posicao + 1).replace(/[.,]/g, '');
  return `${inteira}${somenteValidos[posicao]}${decimais}`;
}

/** Número para o campo de texto, com vírgula: 0.5 => "0,5". */
export function numeroParaCampo(valor: number): string {
  return String(valor).replace('.', ',');
}

/** Quantidade para exibição: formatarQuantidade(0.5, 'kg') => "0,5 kg". */
export function formatarQuantidade(valor: number, unidade: UnidadeMedida): string {
  const texto = valor.toLocaleString('pt-BR', { maximumFractionDigits: 4 });
  return `${texto} ${rotuloUnidade(unidade)}`;
}

/** true se as duas unidades são da mesma natureza (kg e g, L e ml). Só entre elas dá para converter. */
export function mesmaNatureza(a: UnidadeMedida, b: UnidadeMedida): boolean {
  return unidadesCompativeis(a).includes(b);
}
