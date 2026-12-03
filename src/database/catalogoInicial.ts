import type { Fornecedor, Ingrediente } from '../types';

// Catálogo base gravado no banco na primeira execução. Não há tela para cadastrar
// ingredientes e fornecedores ainda; sem isso, as receitas não teriam o que escolher.
// Os preços são valores iniciais de referência.

export const fornecedoresIniciais: Fornecedor[] = [
  { id: 'f1', nome: 'Atacadão Central' },
  { id: 'f2', nome: 'Distribuidora Trigo Bom' },
  { id: 'f3', nome: 'Mercado do Seu Zé' },
];

// Fornecedor usado nos ingredientes que o próprio usuário cadastra (que informa só o preço, sem fornecedor).
export const FORNECEDOR_USUARIO: Fornecedor = { id: 'f-usuario', nome: 'Preço informado por você' };

export const ingredientesIniciais: Ingrediente[] = [
  {
    id: 'i1',
    padrao: true,
    nome: 'Farinha de trigo',
    unidade: 'kg',
    precos: [
      { fornecedorId: 'f1', preco: 4.2, atualizadoEm: '2026-08-20' },
      { fornecedorId: 'f2', preco: 3.9, atualizadoEm: '2026-08-25' },
    ],
  },
  {
    id: 'i2',
    padrao: true,
    nome: 'Açúcar refinado',
    unidade: 'kg',
    precos: [
      { fornecedorId: 'f1', preco: 5.1, atualizadoEm: '2026-08-18' },
      { fornecedorId: 'f3', preco: 4.8, atualizadoEm: '2026-08-27' },
    ],
  },
  {
    id: 'i3',
    padrao: true,
    nome: 'Ovos',
    unidade: 'unidade',
    precos: [
      { fornecedorId: 'f3', preco: 0.65, atualizadoEm: '2026-08-29' },
      { fornecedorId: 'f1', preco: 0.7, atualizadoEm: '2026-08-15' },
    ],
  },
  {
    id: 'i4',
    padrao: true,
    nome: 'Manteiga',
    unidade: 'kg',
    precos: [{ fornecedorId: 'f2', preco: 32.0, atualizadoEm: '2026-08-22' }],
  },
  {
    id: 'i5',
    padrao: true,
    nome: 'Chocolate em pó',
    unidade: 'kg',
    precos: [
      { fornecedorId: 'f2', preco: 18.5, atualizadoEm: '2026-08-19' },
      { fornecedorId: 'f1', preco: 19.9, atualizadoEm: '2026-08-10' },
    ],
  },
];
