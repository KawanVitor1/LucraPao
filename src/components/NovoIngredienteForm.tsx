import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable } from 'react-native';
import type { Ingrediente, UnidadeMedida } from '../types';
import type {
  DadosNovoIngrediente,
  ResultadoExclusao,
  ResultadoIngrediente,
} from '../database/ingredientesRepository';
import { melhorPreco } from '../utils/calculos';
import { confirmar } from '../utils/confirmar';
import { encontrarIngredienteSemelhante } from '../utils/ingredientes';
import {
  converterQuantidade,
  filtrarEntradaNumerica,
  lerQuantidade,
  nomeUnidade,
  numeroParaCampo,
  rotuloUnidade,
  TODAS_UNIDADES,
  unidadesCompativeis,
} from '../utils/unidades';
import { SeletorUnidade } from './SeletorUnidade';
import { colors, radius, spacing, typography } from '../theme/theme';

interface NovoIngredienteFormProps {
  ingredientes: Ingrediente[]; // os que já existem, para evitar duplicados
  onSalvar: (dados: DadosNovoIngrediente) => Promise<ResultadoIngrediente>;
  onSalvo: (ingrediente: Ingrediente) => void;
  onCancelar: () => void;
  // Preenchidos só na edição:
  ingredienteExistente?: Ingrediente;
  receitasUsando?: number; // em quantas receitas salvas o ingrediente aparece
  onExcluir?: () => Promise<ResultadoExclusao>;
  onExcluido?: () => void;
}

function mensagemDaExclusao(resultado: Extract<ResultadoExclusao, { ok: false }>): string {
  if (resultado.motivo === 'nao-encontrado') {
    return 'Esse ingrediente não existe mais. Feche e tente novamente.';
  }
  const lista = resultado.receitas.slice(0, 3).join(', ');
  const outras = resultado.receitas.length - 3;
  const nomes = outras > 0 ? `${lista} e mais ${outras}` : lista;
  return `Não dá para excluir: este ingrediente é usado em ${resultado.receitas.length} receita(s) (${nomes}). Tire-o dessas receitas antes.`;
}

function mensagemDoErro(resultado: Extract<ResultadoIngrediente, { ok: false }>): string {
  switch (resultado.motivo) {
    case 'duplicado':
      return `Já existe "${resultado.existente}". Use o ingrediente que já está na lista.`;
    case 'nao-encontrado':
      return 'Esse ingrediente não existe mais. Feche e tente novamente.';
    case 'unidade-em-uso':
      return `Este ingrediente é usado em ${resultado.receitas} receita(s). Só é possível trocar para uma unidade da mesma natureza (kg e g, ou L e ml).`;
  }
}

export function NovoIngredienteForm({
  ingredientes,
  onSalvar,
  onSalvo,
  onCancelar,
  ingredienteExistente,
  receitasUsando = 0,
  onExcluir,
  onExcluido,
}: NovoIngredienteFormProps) {
  const editando = !!ingredienteExistente;
  const [nome, setNome] = useState(ingredienteExistente?.nome ?? '');
  const [unidade, setUnidade] = useState<UnidadeMedida>(ingredienteExistente?.unidade ?? 'kg');
  const [precoTexto, setPrecoTexto] = useState(() => {
    const preco = ingredienteExistente ? melhorPreco(ingredienteExistente) : null;
    return preco ? numeroParaCampo(preco.preco) : '';
  });
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  // Se o ingrediente já está em receitas salvas, só dá para trocar entre unidades da mesma natureza.
  const opcoesUnidade =
    editando && receitasUsando > 0 && ingredienteExistente
      ? unidadesCompativeis(ingredienteExistente.unidade)
      : TODAS_UNIDADES;

  // Trocar a unidade (kg -> g) converte o preço junto, para o custo continuar o mesmo: R$ 4/kg = R$ 0,004/g.
  // Só na edição: ao criar, o preço digitado já vale para a unidade que o usuário escolher.
  function trocarUnidade(nova: UnidadeMedida) {
    if (editando) {
      const preco = lerQuantidade(precoTexto);
      const fator = converterQuantidade(1, nova, unidade); // quantas unidades antigas cabem em 1 nova
      if (preco !== null && fator !== null) {
        setPrecoTexto(numeroParaCampo(Math.round(preco * fator * 1e6) / 1e6));
      }
    }
    setUnidade(nova);
  }

  async function salvar() {
    if (salvando) return;

    const nomeDigitado = nome.trim();
    if (!nomeDigitado) {
      setErro('Informe o nome do ingrediente.');
      return;
    }
    const preco = lerQuantidade(precoTexto);
    if (preco === null) {
      setErro('Informe o preço, por exemplo 4,50.');
      return;
    }
    // Na edição o ingrediente não conta como parecido com ele mesmo.
    const outros = ingredientes.filter((i) => i.id !== ingredienteExistente?.id);
    const parecido = encontrarIngredienteSemelhante(nomeDigitado, outros);
    if (parecido) {
      setErro(`Já existe "${parecido.nome}". Use o ingrediente que já está na lista.`);
      return;
    }

    setSalvando(true);
    setErro(null);
    try {
      const resultado = await onSalvar({ nome: nomeDigitado, unidade, preco });
      if (!resultado.ok) {
        setErro(mensagemDoErro(resultado));
        setSalvando(false);
        return;
      }
      onSalvo(resultado.ingrediente);
    } catch {
      setErro('Não foi possível salvar o ingrediente. Tente novamente.');
      setSalvando(false);
    }
  }

  async function excluir() {
    if (!onExcluir || !ingredienteExistente || salvando) return;
    const confirmado = await confirmar(
      'Excluir ingrediente',
      `Tem certeza que deseja excluir "${ingredienteExistente.nome}"? Essa ação não pode ser desfeita.`
    );
    if (!confirmado) return;

    setSalvando(true);
    setErro(null);
    try {
      const resultado = await onExcluir();
      if (!resultado.ok) {
        setErro(mensagemDaExclusao(resultado));
        setSalvando(false);
        return;
      }
      onExcluido?.();
    } catch {
      setErro('Não foi possível excluir o ingrediente. Tente novamente.');
      setSalvando(false);
    }
  }

  return (
    <View style={styles.card}>
      <Text style={styles.titulo}>{editando ? 'Editar ingrediente' : 'Novo ingrediente'}</Text>
      {editando && receitasUsando > 0 && (
        <Text style={styles.aviso}>
          Usado em {receitasUsando} receita(s). As mudanças valem para todas elas.
        </Text>
      )}

      <Text style={styles.label}>Nome</Text>
      <TextInput
        style={styles.input}
        placeholder="Ex.: Fermento biológico"
        placeholderTextColor={colors.textSecondary}
        value={nome}
        onChangeText={setNome}
      />

      <Text style={styles.label}>Unidade em que você compra</Text>
      <SeletorUnidade opcoes={opcoesUnidade} valor={unidade} onChange={trocarUnidade} />
      <Text style={styles.dica}>
        {nomeUnidade(unidade)}. Na receita você poderá usar outra unidade da mesma natureza (por
        exemplo, comprar em kg e usar em g).
        {editando && ' Ao trocar a unidade, o preço é convertido para manter o mesmo valor (R$ 4/kg = R$ 0,004/g).'}
      </Text>

      <Text style={styles.label}>Preço por {rotuloUnidade(unidade)} (R$)</Text>
      <TextInput
        style={[styles.input, styles.inputPreco]}
        keyboardType="decimal-pad"
        placeholder="Ex.: 4,50"
        placeholderTextColor={colors.textSecondary}
        value={precoTexto}
        onChangeText={(texto) => setPrecoTexto(filtrarEntradaNumerica(texto))}
      />

      {erro && <Text style={styles.erro}>{erro}</Text>}

      <View style={styles.acoes}>
        <Pressable
          style={[styles.botao, styles.botaoCancelar]}
          onPress={onCancelar}
          accessibilityRole="button"
        >
          <Text style={styles.botaoCancelarTexto}>Cancelar</Text>
        </Pressable>
        <Pressable
          style={[styles.botao, styles.botaoSalvar, salvando && styles.botaoDesativado]}
          onPress={salvar}
          disabled={salvando}
          accessibilityRole="button"
        >
          <Text style={styles.botaoSalvarTexto}>
            {salvando ? 'Salvando...' : editando ? 'Salvar alterações' : 'Adicionar ingrediente'}
          </Text>
        </Pressable>
      </View>

      {editando && onExcluir && (
        <Pressable
          style={[styles.botaoExcluir, salvando && styles.botaoDesativado]}
          onPress={excluir}
          disabled={salvando}
          accessibilityRole="button"
        >
          <Text style={styles.botaoExcluirTexto}>Excluir ingrediente</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  titulo: {
    fontSize: typography.size.h2,
    fontWeight: typography.weight.bold,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  aviso: {
    fontSize: typography.size.caption,
    color: colors.neutralInfo,
    marginBottom: spacing.xs,
  },
  label: {
    fontSize: typography.size.label,
    fontWeight: typography.weight.medium,
    color: colors.textSecondary,
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  input: {
    backgroundColor: colors.background,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    fontSize: typography.size.body,
    color: colors.textPrimary,
  },
  inputPreco: {
    maxWidth: 160,
  },
  dica: {
    fontSize: typography.size.caption,
    color: colors.textSecondary,
    marginTop: spacing.xs + 2,
  },
  erro: {
    color: colors.cost,
    fontSize: typography.size.body,
    marginTop: spacing.md,
  },
  acoes: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  botao: {
    minWidth: 112,
    alignItems: 'center',
    borderRadius: radius.sm,
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.lg,
  },
  botaoCancelar: {
    backgroundColor: colors.surfaceAlt,
  },
  botaoCancelarTexto: {
    fontSize: typography.size.label,
    fontWeight: typography.weight.medium,
    color: colors.crust,
  },
  botaoSalvar: {
    backgroundColor: colors.crust,
  },
  botaoSalvarTexto: {
    fontSize: typography.size.label,
    fontWeight: typography.weight.medium,
    color: colors.textOnCrust,
  },
  botaoDesativado: {
    opacity: 0.6,
  },
  botaoExcluir: {
    alignSelf: 'flex-start',
    minWidth: 112,
    alignItems: 'center',
    marginTop: spacing.md,
    borderRadius: radius.sm,
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.costBg,
  },
  botaoExcluirTexto: {
    fontSize: typography.size.label,
    fontWeight: typography.weight.medium,
    color: colors.cost,
  },
});
