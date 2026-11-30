import type { SQLiteDatabase } from 'expo-sqlite';
import type { Ingrediente, UnidadeMedida } from '../types';
import { chaveDeComparacao, limparNomeIngrediente } from '../utils/ingredientes';
import { converterQuantidade, mesmaNatureza } from '../utils/unidades';
import { gerarId } from '../utils/id';
import { FORNECEDOR_USUARIO } from './catalogoInicial';

interface IngredienteLinha {
  id: string;
  nome: string;
  unidade: string;
  padrao: number;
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
    'SELECT id, nome, unidade, padrao FROM ingredientes ORDER BY nome COLLATE NOCASE'
  );
  const precos = await db.getAllAsync<PrecoLinha>(
    'SELECT ingrediente_id, fornecedor_id, preco, atualizado_em FROM precos_ingrediente'
  );

  return linhas.map((linha) => ({
    id: linha.id,
    nome: linha.nome,
    unidade: linha.unidade as UnidadeMedida,
    padrao: linha.padrao === 1,
    precos: precos
      .filter((p) => p.ingrediente_id === linha.id)
      .map((p) => ({
        fornecedorId: p.fornecedor_id,
        preco: p.preco,
        atualizadoEm: p.atualizado_em,
      })),
  }));
}

export interface DadosNovoIngrediente {
  nome: string;
  unidade: UnidadeMedida; // unidade em que o ingrediente é comprado; o preço abaixo é por essa unidade
  preco: number;
}

export type ResultadoIngrediente =
  | { ok: true; ingrediente: Ingrediente }
  | { ok: false; motivo: 'duplicado'; existente: string }
  | { ok: false; motivo: 'nao-encontrado' }
  | { ok: false; motivo: 'unidade-em-uso'; receitas: number };

export type ResultadoCriarIngrediente = ResultadoIngrediente;

/**
 * Cadastra um ingrediente novo (e o preço informado) e o devolve pronto para usar nas receitas.
 * Se já existir um com nome igual (ignorando acento, maiúsculas, plural e "de/da"), não cria e devolve o existente.
 */
export async function criarIngrediente(
  db: SQLiteDatabase,
  dados: DadosNovoIngrediente
): Promise<ResultadoCriarIngrediente> {
  const nome = limparNomeIngrediente(dados.nome);
  const chave = chaveDeComparacao(nome);

  const existente = await db.getFirstAsync<{ nome: string }>(
    'SELECT nome FROM ingredientes WHERE chave_nome = ?',
    chave
  );
  if (existente) return { ok: false, motivo: 'duplicado', existente: existente.nome };

  const id = gerarId();
  const atualizadoEm = new Date().toISOString().slice(0, 10);

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      'INSERT INTO ingredientes (id, nome, unidade, chave_nome) VALUES (?, ?, ?, ?)',
      id,
      nome,
      dados.unidade,
      chave
    );
    await db.runAsync(
      'INSERT INTO precos_ingrediente (ingrediente_id, fornecedor_id, preco, atualizado_em) VALUES (?, ?, ?, ?)',
      id,
      FORNECEDOR_USUARIO.id,
      dados.preco,
      atualizadoEm
    );
  });

  return {
    ok: true,
    ingrediente: {
      id,
      nome,
      unidade: dados.unidade,
      padrao: false,
      precos: [{ fornecedorId: FORNECEDOR_USUARIO.id, preco: dados.preco, atualizadoEm }],
    },
  };
}

/** Em quantas receitas salvas o ingrediente é usado. */
export async function contarReceitasQueUsam(
  db: SQLiteDatabase,
  ingredienteId: string
): Promise<number> {
  const linha = await db.getFirstAsync<{ n: number }>(
    'SELECT COUNT(DISTINCT produto_id) AS n FROM itens_receita WHERE ingrediente_id = ?',
    ingredienteId
  );
  return linha?.n ?? 0;
}

export interface DadosAtualizacaoIngrediente extends DadosNovoIngrediente {
  id: string;
}

/**
 * Altera um ingrediente que já existe (mesmo id, então as receitas continuam ligadas a ele).
 * Regras: o nome não pode repetir o de OUTRO ingrediente; e a unidade só pode
 * mudar para outra natureza (ex.: kg para litros) se nenhuma receita salva usar o ingrediente.
 * Quem chama informa o preço já na unidade nova.
 */
export async function atualizarIngrediente(
  db: SQLiteDatabase,
  dados: DadosAtualizacaoIngrediente
): Promise<ResultadoIngrediente> {
  const atual = await db.getFirstAsync<{ id: string; unidade: string }>(
    'SELECT id, unidade FROM ingredientes WHERE id = ?',
    dados.id
  );
  if (!atual) return { ok: false, motivo: 'nao-encontrado' };
  const unidadeAtual = atual.unidade as UnidadeMedida;

  const nome = limparNomeIngrediente(dados.nome);
  const chave = chaveDeComparacao(nome);
  const duplicado = await db.getFirstAsync<{ nome: string }>(
    'SELECT nome FROM ingredientes WHERE chave_nome = ? AND id <> ?',
    chave,
    dados.id
  );
  if (duplicado) return { ok: false, motivo: 'duplicado', existente: duplicado.nome };

  if (!mesmaNatureza(unidadeAtual, dados.unidade)) {
    const receitas = await contarReceitasQueUsam(db, dados.id);
    if (receitas > 0) return { ok: false, motivo: 'unidade-em-uso', receitas };
  }

  // Preço: o ingrediente pode ter vários preços (um por fornecedor; é o caso dos predefinidos) e o app usa o menor.
  // Se o preço informado é o mesmo que já valia (já na unidade nova), os preços dos fornecedores são mantidos
  // (e só convertidos, se a unidade mudou). Se o usuário digitou outro preço, ele passa a ser o único preço.
  const precos = await db.getAllAsync<{ preco: number }>(
    'SELECT preco FROM precos_ingrediente WHERE ingrediente_id = ?',
    dados.id
  );
  const fator = converterQuantidade(1, dados.unidade, unidadeAtual); // preço por unidade nova = preço antigo x fator
  const menorAtual = precos.length > 0 ? Math.min(...precos.map((p) => p.preco)) : null;
  const precoEsperado = menorAtual !== null && fator !== null ? menorAtual * fator : null;
  const precoMudou = precoEsperado === null || Math.abs(dados.preco - precoEsperado) > 5e-7;

  const atualizadoEm = new Date().toISOString().slice(0, 10);
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      'UPDATE ingredientes SET nome = ?, unidade = ?, chave_nome = ? WHERE id = ?',
      nome,
      dados.unidade,
      chave,
      dados.id
    );
    if (precoMudou) {
      await db.runAsync('DELETE FROM precos_ingrediente WHERE ingrediente_id = ?', dados.id);
      await db.runAsync(
        'INSERT INTO precos_ingrediente (ingrediente_id, fornecedor_id, preco, atualizado_em) VALUES (?, ?, ?, ?)',
        dados.id,
        FORNECEDOR_USUARIO.id,
        dados.preco,
        atualizadoEm
      );
    } else if (dados.unidade !== unidadeAtual && fator !== null) {
      await db.runAsync(
        'UPDATE precos_ingrediente SET preco = ROUND(preco * ?, 9) WHERE ingrediente_id = ?',
        fator,
        dados.id
      );
    }
  });

  const ingrediente = (await listarIngredientes(db)).find((i) => i.id === dados.id);
  return ingrediente ? { ok: true, ingrediente } : { ok: false, motivo: 'nao-encontrado' };
}

/** Nomes das receitas salvas que usam o ingrediente (em ordem alfabética). */
export async function listarReceitasQueUsam(
  db: SQLiteDatabase,
  ingredienteId: string
): Promise<string[]> {
  const linhas = await db.getAllAsync<{ nome: string }>(
    `SELECT DISTINCT p.nome AS nome
       FROM itens_receita ir
       JOIN produtos p ON p.id = ir.produto_id
      WHERE ir.ingrediente_id = ?
      ORDER BY p.nome COLLATE NOCASE`,
    ingredienteId
  );
  return linhas.map((linha) => linha.nome);
}

export type ResultadoExclusao =
  | { ok: true }
  | { ok: false; motivo: 'nao-encontrado' }
  | { ok: false; motivo: 'em-uso'; receitas: string[] };

/**
 * Exclui um ingrediente (padrão ou personalizado) e os preços dele.
 * Se alguma receita salva usa o ingrediente, não exclui: apagar em silêncio mudaria o custo dessas receitas.
 * O usuário precisa tirar o ingrediente das receitas primeiro.
 */
export async function excluirIngrediente(
  db: SQLiteDatabase,
  ingredienteId: string
): Promise<ResultadoExclusao> {
  const existe = await db.getFirstAsync<{ id: string }>(
    'SELECT id FROM ingredientes WHERE id = ?',
    ingredienteId
  );
  if (!existe) return { ok: false, motivo: 'nao-encontrado' };

  const receitas = await listarReceitasQueUsam(db, ingredienteId);
  if (receitas.length > 0) return { ok: false, motivo: 'em-uso', receitas };

  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM precos_ingrediente WHERE ingrediente_id = ?', ingredienteId);
    await db.runAsync('DELETE FROM ingredientes WHERE id = ?', ingredienteId);
  });
  return { ok: true };
}
