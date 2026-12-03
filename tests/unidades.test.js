// Testes de unidades de medida e leitura de números digitados. Rodar com: npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const U = require('../.test-build/utils/unidades.js');

test('conversões só dentro da mesma natureza', () => {
  assert.equal(U.converterQuantidade(300, 'g', 'kg'), 0.3);
  assert.equal(U.converterQuantidade(0.5, 'kg', 'g'), 500);
  assert.equal(U.converterQuantidade(0.3, 'kg', 'g'), 300); // sem ruído de ponto flutuante
  assert.equal(U.converterQuantidade(1, 'l', 'ml'), 1000);
  assert.equal(U.converterQuantidade(250, 'ml', 'l'), 0.25);
  assert.equal(U.converterQuantidade(4, 'unidade', 'unidade'), 4);
  assert.equal(U.converterQuantidade(1, 'kg', 'ml'), null);
  assert.equal(U.converterQuantidade(1, 'l', 'g'), null);
  assert.equal(U.converterQuantidade(1, 'g', 'unidade'), null);
  assert.equal(U.converterQuantidade(2, 'unidade', 'kg'), null);
});

test('unidades compatíveis e rótulos', () => {
  assert.deepEqual(U.unidadesCompativeis('kg'), ['kg', 'g']);
  assert.deepEqual(U.unidadesCompativeis('ml'), ['l', 'ml']);
  assert.deepEqual(U.unidadesCompativeis('unidade'), ['unidade']);
  assert.equal(U.mesmaNatureza('kg', 'g'), true);
  assert.equal(U.mesmaNatureza('kg', 'l'), false);
  assert.deepEqual(['kg', 'g', 'l', 'ml', 'unidade'].map(U.rotuloUnidade), ['kg', 'g', 'L', 'ml', 'un']);
});

test('lerQuantidade aceita vírgula e ponto (preço de venda, rendimento, quantidades)', () => {
  assert.equal(U.lerQuantidade('12,5'), 12.5);
  assert.equal(U.lerQuantidade('12,50'), 12.5);
  assert.equal(U.lerQuantidade('12.5'), 12.5);
  assert.equal(U.lerQuantidade('0,5'), 0.5);
  assert.equal(U.lerQuantidade('300'), 300);
  assert.equal(U.lerQuantidade('0,'), 0, 'digitação parcial');
  assert.equal(U.lerQuantidade(''), null);
  assert.equal(U.lerQuantidade(','), null);
  assert.equal(U.lerQuantidade('abc'), null);
  assert.equal(U.lerQuantidade('R$ 12'), null);
});

test('filtrarEntradaNumerica mantém só dígitos e um separador decimal', () => {
  assert.equal(U.filtrarEntradaNumerica('12,5'), '12,5');
  assert.equal(U.filtrarEntradaNumerica('0,'), '0,');
  assert.equal(U.filtrarEntradaNumerica('1,5,3'), '1,53');
  assert.equal(U.filtrarEntradaNumerica('R$ 12,50'), '12,50');
  assert.equal(U.filtrarEntradaNumerica('abc'), '');
});

test('formatação de quantidade e número para o campo', () => {
  assert.equal(U.numeroParaCampo(12.5), '12,5');
  assert.equal(U.formatarQuantidade(0.5, 'kg'), '0,5 kg');
  assert.equal(U.formatarQuantidade(300, 'g'), '300 g');
  assert.equal(U.formatarQuantidade(1.5, 'l'), '1,5 L');
  assert.equal(U.formatarQuantidade(4, 'unidade'), '4 un');
});
