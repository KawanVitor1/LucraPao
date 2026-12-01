// Tipos centrais do domínio do LucraPão.
// Mantidos simples de propósito — o objetivo é modelar o suficiente para
// telas essenciais funcionarem com dados mockados, sem acoplar a um backend.

export interface Fornecedor {
  id: string;
  nome: string;
}

export interface PrecoFornecedor {
  fornecedorId: string;
  preco: number; // preço por unidade de medida do ingrediente
  atualizadoEm: string; // ISO date
}

export type UnidadeMedida = 'g' | 'kg' | 'ml' | 'l' | 'unidade';

export interface Ingrediente {
  id: string;
  nome: string;
  unidade: UnidadeMedida;
  padrao: boolean; // true: ingrediente predefinido do sistema (não editável); false: cadastrado pelo usuário
  precos: PrecoFornecedor[]; // um ingrediente pode ter preços de vários fornecedores
}

export interface ItemReceita {
  ingredienteId: string;
  quantidade: number;
  // Unidade em que a quantidade foi informada. Pode ser diferente da unidade do ingrediente
  // (ex.: o preço é por kg, mas a receita usa 300 g), desde que seja da mesma natureza (massa, volume ou contagem).
  unidade: UnidadeMedida;
}

export interface Produto {
  id: string;
  nome: string;
  categoria: string;
  itensReceita: ItemReceita[];
  precoVenda: number;
  rendimento: number; // quantas unidades a receita produz
  // Custos que não são ingredientes (embalagem, gás, mão de obra...), em R$ para a receita inteira.
  outrosCustos: number;
  imagemEmoji: string; // placeholder visual leve, sem depender de upload de imagem
}

export interface HistoricoCusto {
  produtoId: string;
  data: string; // ISO date
  custoUnitario: number;
}

// --- Tipos derivados/calculados ---

/** Item da receita que não entrou no custo, e por quê. */
export interface ItemIgnorado {
  ingredienteId: string;
  nome: string;
  motivo: 'ingrediente-nao-encontrado' | 'sem-preco' | 'unidade-incompativel';
}

export interface CustoProduto {
  custoIngredientes: number; // soma dos ingredientes
  outrosCustos: number; // embalagem, gás, mão de obra... (informado pelo usuário)
  custoTotalReceita: number; // ingredientes + outros custos
  custoUnitario: number;
  // null quando o produto ainda não tem preço de venda: sem preço não existe lucro nem margem.
  lucroUnitario: number | null;
  margemLucro: number | null; // fração, ex.: 0.42 = 42%
  // Itens da receita que ficaram fora do custo. Se houver algum, o custo está incompleto (menor que o real).
  itensIgnorados: ItemIgnorado[];
}
