import type { SQLiteDatabase } from 'expo-sqlite';
import { fornecedoresIniciais, ingredientesIniciais } from './catalogoInicial';

export const NOME_BANCO = 'lucrapao.db';

// Versão do esquema, guardada pelo próprio SQLite em PRAGMA user_version.
// Para alterar o esquema no futuro: some 1 aqui e acrescente um bloco `if (versao < N)` abaixo.
const VERSAO_ATUAL = 1;

const ESQUEMA_V1 = `
  CREATE TABLE fornecedores (
    id   TEXT PRIMARY KEY NOT NULL,
    nome TEXT NOT NULL
  );

  CREATE TABLE ingredientes (
    id      TEXT PRIMARY KEY NOT NULL,
    nome    TEXT NOT NULL,
    unidade TEXT NOT NULL
  );

  CREATE TABLE precos_ingrediente (
    ingrediente_id TEXT NOT NULL REFERENCES ingredientes(id) ON DELETE CASCADE,
    fornecedor_id  TEXT NOT NULL REFERENCES fornecedores(id),
    preco          REAL NOT NULL,
    atualizado_em  TEXT NOT NULL,
    PRIMARY KEY (ingrediente_id, fornecedor_id)
  );

  CREATE TABLE produtos (
    id           TEXT PRIMARY KEY NOT NULL,
    nome         TEXT NOT NULL,
    categoria    TEXT NOT NULL,
    rendimento   REAL NOT NULL,
    preco_venda  REAL NOT NULL,
    imagem_emoji TEXT NOT NULL
  );

  CREATE TABLE itens_receita (
    produto_id     TEXT NOT NULL REFERENCES produtos(id) ON DELETE CASCADE,
    ingrediente_id TEXT NOT NULL REFERENCES ingredientes(id),
    quantidade     REAL NOT NULL,
    PRIMARY KEY (produto_id, ingrediente_id)
  );
`;

/** Cria ou atualiza o esquema do banco. Roda toda vez que o app abre (só aplica o que falta). */
export async function migrarBanco(db: SQLiteDatabase) {
  // Chaves estrangeiras são desligadas por padrão no SQLite, e valem só para esta conexão.
  await db.execAsync('PRAGMA foreign_keys = ON;');

  const linha = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const versao = linha?.user_version ?? 0;
  if (versao >= VERSAO_ATUAL) return;

  await db.withTransactionAsync(async () => {
    if (versao < 1) {
      await db.execAsync(ESQUEMA_V1);

      for (const fornecedor of fornecedoresIniciais) {
        await db.runAsync(
          'INSERT INTO fornecedores (id, nome) VALUES (?, ?)',
          fornecedor.id,
          fornecedor.nome
        );
      }
      for (const ingrediente of ingredientesIniciais) {
        await db.runAsync(
          'INSERT INTO ingredientes (id, nome, unidade) VALUES (?, ?, ?)',
          ingrediente.id,
          ingrediente.nome,
          ingrediente.unidade
        );
        for (const preco of ingrediente.precos) {
          await db.runAsync(
            'INSERT INTO precos_ingrediente (ingrediente_id, fornecedor_id, preco, atualizado_em) VALUES (?, ?, ?, ?)',
            ingrediente.id,
            preco.fornecedorId,
            preco.preco,
            preco.atualizadoEm
          );
        }
      }
    }

    await db.execAsync(`PRAGMA user_version = ${VERSAO_ATUAL};`);
  });
}
