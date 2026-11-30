import type { SQLiteDatabase } from 'expo-sqlite';
import type { ItemReceita, Produto } from '../types';
import { gerarId } from '../utils/id';

/** Dados de um produto antes de ele ter um id (ou seja, antes de ser salvo). */
export type DadosProduto = Omit<Produto, 'id'>;

interface ProdutoLinha {
  id: string;
  nome: string;
  categoria: string;
  rendimento: number;
  preco_venda: number;
  imagem_emoji: string;
}

interface ItemLinha {
  produto_id: string;
  ingrediente_id: string;
  quantidade: number;
}

function montarProduto(linha: ProdutoLinha, itens: ItemLinha[]): Produto {
  return {
    id: linha.id,
    nome: linha.nome,
    categoria: linha.categoria,
    rendimento: linha.rendimento,
    precoVenda: linha.preco_venda,
    imagemEmoji: linha.imagem_emoji,
    itensReceita: itens
      .filter((item) => item.produto_id === linha.id)
      .map((item) => ({ ingredienteId: item.ingrediente_id, quantidade: item.quantidade })),
  };
}

async function gravarItens(db: SQLiteDatabase, produtoId: string, itens: ItemReceita[]) {
  for (const item of itens) {
    await db.runAsync(
      'INSERT INTO itens_receita (produto_id, ingrediente_id, quantidade) VALUES (?, ?, ?)',
      produtoId,
      item.ingredienteId,
      item.quantidade
    );
  }
}

/** Lista todos os produtos, com as receitas. */
export async function listarProdutos(db: SQLiteDatabase): Promise<Produto[]> {
  const linhas = await db.getAllAsync<ProdutoLinha>(
    'SELECT * FROM produtos ORDER BY nome COLLATE NOCASE'
  );
  const itens = await db.getAllAsync<ItemLinha>('SELECT * FROM itens_receita');
  return linhas.map((linha) => montarProduto(linha, itens));
}

/** Busca um produto pelo id. Devolve null se ele não existir. */
export async function buscarProduto(db: SQLiteDatabase, id: string): Promise<Produto | null> {
  const linha = await db.getFirstAsync<ProdutoLinha>('SELECT * FROM produtos WHERE id = ?', id);
  if (!linha) return null;
  const itens = await db.getAllAsync<ItemLinha>(
    'SELECT * FROM itens_receita WHERE produto_id = ?',
    id
  );
  return montarProduto(linha, itens);
}

/** Cadastra um produto novo e devolve o id gerado. */
export async function criarProduto(db: SQLiteDatabase, dados: DadosProduto): Promise<string> {
  const id = gerarId();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO produtos (id, nome, categoria, rendimento, preco_venda, imagem_emoji)
       VALUES (?, ?, ?, ?, ?, ?)`,
      id,
      dados.nome,
      dados.categoria,
      dados.rendimento,
      dados.precoVenda,
      dados.imagemEmoji
    );
    await gravarItens(db, id, dados.itensReceita);
  });
  return id;
}

/** Atualiza os dados e a receita de um produto existente. */
export async function atualizarProduto(db: SQLiteDatabase, produto: Produto): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `UPDATE produtos
          SET nome = ?, categoria = ?, rendimento = ?, preco_venda = ?, imagem_emoji = ?
        WHERE id = ?`,
      produto.nome,
      produto.categoria,
      produto.rendimento,
      produto.precoVenda,
      produto.imagemEmoji,
      produto.id
    );
    await db.runAsync('DELETE FROM itens_receita WHERE produto_id = ?', produto.id);
    await gravarItens(db, produto.id, produto.itensReceita);
  });
}

/** Exclui o produto e a sua receita. */
export async function excluirProduto(db: SQLiteDatabase, id: string): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM itens_receita WHERE produto_id = ?', id);
    await db.runAsync('DELETE FROM produtos WHERE id = ?', id);
  });
}
