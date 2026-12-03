import { Ingrediente, ItemIgnorado, Produto, CustoProduto, PrecoFornecedor } from '../types';
import { converterQuantidade } from './unidades';

/** Retorna o preço mais barato entre os fornecedores cadastrados de um ingrediente. */
export function melhorPreco(ingrediente: Ingrediente): PrecoFornecedor | null {
  if (ingrediente.precos.length === 0) return null;
  return ingrediente.precos.reduce((menor, atual) =>
    atual.preco < menor.preco ? atual : menor
  );
}

// Valores em ponto flutuante acumulam ruído (0,1 + 0,2 = 0,30000000000000004). Arredondar a 6 casas
// elimina o ruído sem perder precisão útil (um milionésimo de real).
function arredondar(valor: number): number {
  return Math.round(valor * 1e6) / 1e6;
}

/**
 * Calcula o custo total, custo unitário, lucro e margem de um produto,
 * a partir da receita cadastrada e dos ingredientes (usando sempre o
 * menor preço disponível entre fornecedores).
 *
 * Itens que não dá para calcular (ingrediente sem preço, inexistente ou com unidade incompatível) não
 * entram na soma, mas são listados em `itensIgnorados` para a tela avisar que o custo está incompleto.
 * Sem preço de venda (0), `lucroUnitario` e `margemLucro` são null.
 */
export function calcularCustoProduto(
  produto: Produto,
  ingredientes: Ingrediente[]
): CustoProduto {
  const itensIgnorados: ItemIgnorado[] = [];

  const somaDosItens = produto.itensReceita.reduce((total, item) => {
    const ingrediente = ingredientes.find((i) => i.id === item.ingredienteId);
    if (!ingrediente) {
      itensIgnorados.push({
        ingredienteId: item.ingredienteId,
        nome: item.ingredienteId,
        motivo: 'ingrediente-nao-encontrado',
      });
      return total;
    }
    const preco = melhorPreco(ingrediente);
    if (!preco) {
      itensIgnorados.push({ ingredienteId: ingrediente.id, nome: ingrediente.nome, motivo: 'sem-preco' });
      return total;
    }
    // O preço é por unidade do ingrediente (ex.: R$/kg); a receita pode usar outra unidade (ex.: g).
    // Se forem de naturezas diferentes (ex.: g e ml), não há conversão correta: o item não entra na conta.
    const quantidade = converterQuantidade(item.quantidade, item.unidade, ingrediente.unidade);
    if (quantidade === null) {
      itensIgnorados.push({
        ingredienteId: ingrediente.id,
        nome: ingrediente.nome,
        motivo: 'unidade-incompativel',
      });
      return total;
    }
    return total + preco.preco * quantidade;
  }, 0);

  const custoIngredientes = arredondar(somaDosItens);
  const outrosCustos = produto.outrosCustos > 0 ? arredondar(produto.outrosCustos) : 0;
  const custoTotalReceita = arredondar(custoIngredientes + outrosCustos);
  const rendimento = produto.rendimento > 0 ? produto.rendimento : 1;
  const custoUnitario = arredondar(custoTotalReceita / rendimento);

  const temPrecoDeVenda = produto.precoVenda > 0;
  const lucroUnitario = temPrecoDeVenda ? arredondar(produto.precoVenda - custoUnitario) : null;
  const margemLucro =
    lucroUnitario !== null ? arredondar(lucroUnitario / produto.precoVenda) : null;

  return {
    custoIngredientes,
    outrosCustos,
    custoTotalReceita,
    custoUnitario,
    lucroUnitario,
    margemLucro,
    itensIgnorados,
  };
}

/**
 * Preço de venda necessário para chegar a uma margem desejada: preço = custo ÷ (1 − margem).
 * Ex.: custo R$ 2,00 e margem de 60% => R$ 5,00 (lucro R$ 3,00 = 60% de R$ 5,00).
 * O resultado sobe para o centavo seguinte, para a margem real nunca ficar abaixo da desejada.
 * Devolve null quando não dá para calcular: margem fora de 0 a 99,9% ou custo zerado.
 */
export function calcularPrecoSugerido(custoUnitario: number, margemDesejada: number): number | null {
  if (!(margemDesejada >= 0) || margemDesejada >= 1) return null;
  if (!(custoUnitario > 0)) return null;
  const preco = custoUnitario / (1 - margemDesejada);
  // -1e-9 evita subir um centavo à toa quando a conta já dá um valor exato (ex.: 5,0000000001).
  return Math.ceil(preco * 100 - 1e-9) / 100;
}

const TEXTO_DO_MOTIVO: Record<ItemIgnorado['motivo'], string> = {
  'ingrediente-nao-encontrado': 'ingrediente não encontrado',
  'sem-preco': 'sem preço',
  'unidade-incompativel': 'unidade incompatível',
};

/** "Ovos (sem preço), Leite (unidade incompatível)": para avisar quais itens ficaram fora do custo. */
export function descreverItensIgnorados(itens: ItemIgnorado[]): string {
  return itens.map((item) => `${item.nome} (${TEXTO_DO_MOTIVO[item.motivo]})`).join(', ');
}

export function formatarMoeda(valor: number): string {
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

/** Moeda ou "—" quando não há valor (ex.: lucro de um produto sem preço de venda). */
export function formatarMoedaOuTraco(valor: number | null): string {
  return valor === null ? '—' : formatarMoedaPrecisa(valor);
}

/**
 * Moeda com mais casas quando o valor é pequeno: R$ 0,1667 e R$ 0,0043 em vez de R$ 0,17 e R$ 0,00.
 * Assim o custo por unidade multiplicado pelo rendimento se aproxima do custo total.
 * Valores a partir de R$ 1 seguem com 2 casas.
 */
export function formatarMoedaPrecisa(valor: number): string {
  const maximo = Math.abs(valor) < 1 ? 4 : 2;
  return valor.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: maximo,
  });
}

/** Percentual com até 1 casa decimal (83,8%), ou "—" quando não há valor. */
export function formatarPercentual(valor: number | null): string {
  if (valor === null) return '—';
  // 0,8765 x 100 dá 87,64999… em ponto flutuante e arredondaria para 87,6%. O pequeno acréscimo (1e-7)
  // faz o meio exato ir para cima, como o usuário espera (87,7%).
  const sinal = valor < 0 ? -1 : 1;
  const percentual = (sinal * Math.round(Math.abs(valor) * 1000 + 1e-7)) / 10;
  return `${percentual.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`;
}
