import type { SQLiteDatabase } from 'expo-sqlite';
import { chaveDeComparacao } from '../utils/ingredientes';
import { FORNECEDOR_USUARIO, fornecedoresIniciais, ingredientesIniciais } from './catalogoInicial';

export const NOME_BANCO = 'lucrapao.db';

// Versão do esquema, guardada pelo próprio SQLite em PRAGMA user_version.
// Para alterar o esquema no futuro: some 1 aqui e acrescente um bloco `if (versao < N)` abaixo.
const VERSAO_ATUAL = 4;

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

    // Versão 2: unidade própria em cada item da receita e proteção contra ingredientes duplicados.
    if (versao < 2) {
      // Antes da versão 2, a quantidade era sempre na unidade do ingrediente. Copiar essa unidade
      // para os itens que já existem mantém as receitas antigas com o mesmo significado e o mesmo custo.
      await db.execAsync(`
        ALTER TABLE itens_receita ADD COLUMN unidade TEXT;
        UPDATE itens_receita
           SET unidade = (SELECT unidade FROM ingredientes WHERE ingredientes.id = itens_receita.ingrediente_id);
        ALTER TABLE ingredientes ADD COLUMN chave_nome TEXT;
      `);

      await db.runAsync(
        'INSERT OR IGNORE INTO fornecedores (id, nome) VALUES (?, ?)',
        FORNECEDOR_USUARIO.id,
        FORNECEDOR_USUARIO.nome
      );

      const existentes = await db.getAllAsync<{ id: string; nome: string }>(
        'SELECT id, nome FROM ingredientes'
      );
      for (const ingrediente of existentes) {
        await db.runAsync(
          'UPDATE ingredientes SET chave_nome = ? WHERE id = ?',
          chaveDeComparacao(ingrediente.nome),
          ingrediente.id
        );
      }
      await db.execAsync(
        'CREATE UNIQUE INDEX idx_ingredientes_chave_nome ON ingredientes(chave_nome);'
      );
    }

    // Versão 3: marca quais ingredientes são os predefinidos do sistema (esses não podem ser editados).
    if (versao < 3) {
      await db.execAsync('ALTER TABLE ingredientes ADD COLUMN padrao INTEGER NOT NULL DEFAULT 0;');
      for (const ingrediente of ingredientesIniciais) {
        await db.runAsync('UPDATE ingredientes SET padrao = 1 WHERE id = ?', ingrediente.id);
      }
    }

    // Versão 4: "outros custos" da receita (embalagem, gás, mão de obra...). Produtos antigos ficam com 0,
    // então o custo e a margem deles não mudam.
    if (versao < 4) {
      await db.execAsync('ALTER TABLE produtos ADD COLUMN outros_custos REAL NOT NULL DEFAULT 0;');
    }

    await db.execAsync(`PRAGMA user_version = ${VERSAO_ATUAL};`);
  });
}
