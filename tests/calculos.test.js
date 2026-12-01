// Testes do cálculo de custo e lucro. Rodar com: npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  calcularCustoProduto,
  descreverItensIgnorados,
  formatarMoeda,
  formatarMoedaOuTraco,
  formatarMoedaPrecisa,
  formatarPercentual,
  melhorPreco,
} = require('../.test-build/utils/calculos.js');

const ingrediente = (id, unidade, preco, nome = id) => ({
  id,
  nome,
  unidade,
  padrao: false,
  precos: preco === null ? [] : [{ fornecedorId: 'f', preco, atualizadoEm: '2026-01-01' }],
});
const produto = (itensReceita, rendimento, precoVenda) => ({
  id: 'p',
  nome: 'p',
  categoria: '',
  rendimento,
  precoVenda,
  imagemEmoji: '',
  itensReceita,
});
const item = (ingredienteId, quantidade, unidade) => ({ ingredienteId, quantidade, unidade });
// O cálculo arredonda a 6 casas, por isso a tolerância padrão é de 1e-6.
const quase = (atual, esperado, tolerancia = 1e-6) =>
  assert.ok(Math.abs(atual - esperado) < tolerancia, `${atual} deveria ser ${esperado}`);

test('melhorPreco escolhe o menor preço entre os fornecedores', () => {
  const ing = {
    ...ingrediente('a', 'kg', null),
    precos: [
      { fornecedorId: 'f1', preco: 4.2, atualizadoEm: '' },
      { fornecedorId: 'f2', preco: 3.9, atualizadoEm: '' },
    ],
  };
  assert.equal(melhorPreco(ing).preco, 3.9);
  assert.equal(melhorPreco(ingrediente('b', 'kg', null)), null);
});

test('custo, lucro e margem: exemplo completo', () => {
  // 0,3 kg de farinha (R$ 3,90/kg) + 2 ovos (R$ 0,65) = 1,17 + 1,30; rende 4; vende a R$ 5
  const ings = [ingrediente('farinha', 'kg', 3.9), ingrediente('ovos', 'unidade', 0.65)];
  const r = calcularCustoProduto(
    produto([item('farinha', 0.3, 'kg'), item('ovos', 2, 'unidade')], 4, 5),
    ings
  );
  quase(r.custoTotalReceita, 2.47);
  quase(r.custoUnitario, 0.6175);
  quase(r.lucroUnitario, 4.3825);
  quase(r.margemLucro, 0.8765);
  assert.deepEqual(r.itensIgnorados, []);
});

test('converte a unidade da receita para a unidade do preço (g -> kg, ml -> L)', () => {
  const ings = [ingrediente('farinha', 'kg', 4), ingrediente('leite', 'l', 5)];
  const custo = (itens) => calcularCustoProduto(produto(itens, 1, 100), ings).custoTotalReceita;
  quase(custo([item('farinha', 0.5, 'kg')]), 2);
  quase(custo([item('farinha', 500, 'g')]), 2);
  quase(custo([item('farinha', 300, 'g')]), 1.2);
  quase(custo([item('leite', 250, 'ml')]), 1.25);
  quase(custo([item('leite', 1.5, 'l')]), 7.5);
});

test('sem ruído de ponto flutuante: 0,1 + 0,2 = 0,3', () => {
  const ings = [ingrediente('a', 'unidade', 0.1), ingrediente('b', 'unidade', 0.2)];
  const r = calcularCustoProduto(produto([item('a', 1, 'unidade'), item('b', 1, 'unidade')], 1, 1), ings);
  assert.equal(r.custoTotalReceita, 0.3);
});

test('rendimento zero ou inválido não gera divisão por zero (usa 1)', () => {
  const ings = [ingrediente('a', 'kg', 10)];
  const r = calcularCustoProduto(produto([item('a', 1, 'kg')], 0, 20), ings);
  assert.equal(r.custoUnitario, 10);
  assert.ok(Number.isFinite(r.margemLucro));
});

test('sem preço de venda: lucro e margem são null (não "0%" nem lucro negativo)', () => {
  const r = calcularCustoProduto(produto([item('a', 1, 'kg')], 1, 0), [ingrediente('a', 'kg', 4)]);
  assert.equal(r.custoUnitario, 4);
  assert.equal(r.lucroUnitario, null);
  assert.equal(r.margemLucro, null);
});

test('prejuízo: preço menor que o custo dá lucro e margem negativos', () => {
  const r = calcularCustoProduto(produto([item('a', 1, 'kg')], 1, 3), [ingrediente('a', 'kg', 4)]);
  quase(r.lucroUnitario, -1);
  quase(r.margemLucro, -1 / 3);
});

test('item sem preço NÃO some em silêncio: aparece em itensIgnorados', () => {
  const r = calcularCustoProduto(
    produto([item('a', 1, 'kg'), item('b', 1, 'kg')], 1, 20),
    [ingrediente('a', 'kg', 4, 'Farinha'), ingrediente('b', 'kg', null, 'Manteiga')]
  );
  quase(r.custoTotalReceita, 4); // só a farinha entrou
  assert.deepEqual(r.itensIgnorados, [{ ingredienteId: 'b', nome: 'Manteiga', motivo: 'sem-preco' }]);
  assert.equal(descreverItensIgnorados(r.itensIgnorados), 'Manteiga (sem preço)');
});

test('unidade incompatível (g x ml) e ingrediente inexistente também são avisados', () => {
  const r = calcularCustoProduto(
    produto([item('a', 500, 'ml'), item('fantasma', 1, 'kg')], 1, 20),
    [ingrediente('a', 'kg', 4, 'Farinha')]
  );
  assert.equal(r.custoTotalReceita, 0);
  assert.deepEqual(r.itensIgnorados.map((i) => i.motivo), ['unidade-incompativel', 'ingrediente-nao-encontrado']);
  assert.equal(
    descreverItensIgnorados(r.itensIgnorados),
    'Farinha (unidade incompatível), fantasma (ingrediente não encontrado)'
  );
});

test('item com quantidade 0 não é "ignorado": só custa zero', () => {
  const r = calcularCustoProduto(produto([item('a', 0, 'kg')], 1, 5), [ingrediente('a', 'kg', 4)]);
  assert.equal(r.custoTotalReceita, 0);
  assert.deepEqual(r.itensIgnorados, []);
});

test('formatação: moeda, moeda precisa, traço e percentual', () => {
  const norm = (s) => s.replace(/ /g, ' ');
  assert.equal(norm(formatarMoeda(1234.5)), 'R$ 1.234,50');
  // custos pequenos mostram mais casas, para custo por unidade x rendimento se aproximar do total
  assert.equal(norm(formatarMoedaPrecisa(0.1667)), 'R$ 0,1667');
  assert.equal(norm(formatarMoedaPrecisa(0.0043)), 'R$ 0,0043');
  assert.equal(norm(formatarMoedaPrecisa(0.5)), 'R$ 0,50');
  assert.equal(norm(formatarMoedaPrecisa(1.95)), 'R$ 1,95');
  assert.equal(norm(formatarMoedaPrecisa(10.05)), 'R$ 10,05');
  assert.equal(formatarMoedaOuTraco(null), '—');
  assert.equal(norm(formatarMoedaOuTraco(2)), 'R$ 2,00');
  assert.equal(formatarPercentual(null), '—');
  assert.equal(formatarPercentual(0.8375), '83,8%');
  assert.equal(formatarPercentual(0.8765), '87,7%');
  assert.equal(formatarPercentual(1), '100%');
  assert.equal(formatarPercentual(-0.25), '-25%');
  assert.equal(formatarPercentual(0), '0%');
});
