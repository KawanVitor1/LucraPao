import type { SQLiteDatabase } from 'expo-sqlite';
import type { Ingrediente, UnidadeMedida } from '../types';

interface IngredienteLinha {
  id: string;
  nome: string;
  unidade: string;
}

interface PrecoLinha {
  ingrediente_id: string;
  fornecedor_id: string;
  preco: number;
  atualizado_em: string;
}

/** Lista todos os ingredientes, cada um com os preços de seus fornecedores. */
export async function listarIngredientes(db: SQLiteDatabase): Promise<Ingrediente[]> {
  const linhas = await db.getAllAsync<IngredienteLinha>(
    'SELECT id, nome, unidade FROM ingredientes ORDER BY nome COLLATE NOCASE'
  );
  const precos = await db.getAllAsync<PrecoLinha>(
    'SELECT ingrediente_id, fornecedor_id, preco, atualizado_em FROM precos_ingrediente'
  );

  return linhas.map((linha) => ({
    id: linha.id,
    nome: linha.nome,
    unidade: linha.unidade as UnidadeMedida,
    precos: precos
      .filter((p) => p.ingrediente_id === linha.id)
      .map((p) => ({
        fornecedorId: p.fornecedor_id,
        preco: p.preco,
        atualizadoEm: p.atualizado_em,
      })),
  }));
}
