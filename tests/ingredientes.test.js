// Testes de nomes parecidos entre ingredientes. Rodar com: npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const N = require('../.test-build/utils/ingredientes.js');

const existentes = ['Farinha de trigo', 'Açúcar refinado', 'Ovos', 'Sal', 'Manteiga'].map((nome, i) => ({
  id: String(i),
  nome,
  unidade: 'kg',
  padrao: false,
  precos: [],
}));
const acha = (nome) => N.encontrarIngredienteSemelhante(nome, existentes)?.nome ?? null;

test('acha nomes iguais ou muito parecidos', () => {
  assert.equal(acha('farinha de trigo'), 'Farinha de trigo');
  assert.equal(acha('  FARINHA   DE   TRIGO '), 'Farinha de trigo');
  assert.equal(acha('Farinha trigo'), 'Farinha de trigo', 'sem "de"');
  assert.equal(acha('Farinha de trigoo'), 'Farinha de trigo', 'erro de 1 letra');
  assert.equal(acha('Acucar refinado'), 'Açúcar refinado', 'sem acento');
  assert.equal(acha('Ovo'), 'Ovos', 'singular e plural');
});

test('não bloqueia ingredientes diferentes', () => {
  assert.equal(acha('Sol'), null, 'nome curto não se confunde com "Sal"');
  assert.equal(acha('Açúcar mascavo'), null);
  assert.equal(acha('Farinha de rosca'), null);
  assert.equal(acha('Leite'), null);
  assert.equal(acha('   '), null);
});

test('limparNomeIngrediente', () => {
  assert.equal(N.limparNomeIngrediente('  fermento   biológico '), 'Fermento biológico');
});
