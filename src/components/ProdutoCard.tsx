import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Produto, Ingrediente } from '../types';
import {
  calcularCustoProduto,
  formatarMoeda,
  formatarMoedaPrecisa,
  formatarPercentual,
} from '../utils/calculos';
import { colors, radius, spacing, typography, shadow } from '../theme/theme';

interface ProdutoCardProps {
  produto: Produto;
  ingredientes: Ingrediente[];
  onVisualizar?: () => void;
  onEditar?: () => void;
  onExcluir?: () => void;
}

export function ProdutoCard({
  produto,
  ingredientes,
  onVisualizar,
  onEditar,
  onExcluir,
}: ProdutoCardProps) {
  const { custoUnitario, lucroUnitario, margemLucro, itensIgnorados } = calcularCustoProduto(
    produto,
    ingredientes
  );
  const semPrecoDeVenda = lucroUnitario === null;
  const lucroPositivo = (lucroUnitario ?? 0) >= 0;
  const custoIncompleto = itensIgnorados.length > 0;
  // Sem preço de venda não há margem: o selo fica neutro (cinza) em vez de verde ou vermelho.
  const corDoSelo = semPrecoDeVenda ? colors.textSecondary : lucroPositivo ? colors.profit : colors.cost;
  const fundoDoSelo = semPrecoDeVenda ? colors.surfaceAlt : lucroPositivo ? colors.profitBg : colors.costBg;

  return (
    <View style={styles.card}>
    <Pressable
      onPress={onVisualizar}
      style={({ pressed }) => [styles.linhaPrincipal, pressed && styles.cardPressed]}
    >
      <View style={styles.emojiWrap}>
        <Text style={styles.emoji}>{produto.imagemEmoji}</Text>
      </View>

      <View style={styles.info}>
        <Text style={styles.nome}>{produto.nome}</Text>
        <Text style={styles.categoria}>{produto.categoria}</Text>

        <View style={styles.linhaValores}>
          <Text style={styles.custoTexto}>
            Custo: <Text style={styles.custoValor}>{formatarMoedaPrecisa(custoUnitario)}</Text>
            {custoIncompleto && (
              <Text style={styles.custoValor} accessibilityLabel="custo incompleto">
                {' '}
                ⚠
              </Text>
            )}
          </Text>
          <Text style={styles.vendaTexto}>
            Venda:{' '}
            <Text style={styles.vendaValor}>
              {produto.precoVenda > 0 ? formatarMoeda(produto.precoVenda) : '—'}
            </Text>
          </Text>
        </View>
      </View>

      <View style={[styles.margemBadge, { backgroundColor: fundoDoSelo }]}>
        <Text style={[styles.margemValor, { color: corDoSelo }]}>
          {formatarPercentual(margemLucro)}
        </Text>
        <Text style={styles.margemLabel}>margem</Text>
      </View>
    </Pressable>

    {(onVisualizar || onEditar || onExcluir) && (
      <View style={styles.acoes}>
        {onVisualizar && (
          <Pressable style={[styles.botaoAcao, styles.botaoVer]} onPress={onVisualizar}>
            <Text style={styles.botaoVerTexto}>Visualizar</Text>
          </Pressable>
        )}
        {onEditar && (
          <Pressable style={[styles.botaoAcao, styles.botaoEditar]} onPress={onEditar}>
            <Text style={styles.botaoEditarTexto}>Editar</Text>
          </Pressable>
        )}
        {onExcluir && (
          <Pressable
            style={[styles.botaoAcao, styles.botaoExcluir]}
            onPress={onExcluir}
            accessibilityRole="button"
            accessibilityLabel={`Excluir ${produto.nome}`}
          >
            <Text style={styles.botaoExcluirTexto}>Excluir</Text>
          </Pressable>
        )}
      </View>
    )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    ...shadow.card,
  },
  linhaPrincipal: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  acoes: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  // Tamanho fixo (e não flex: 1) para os botões não esticarem com a largura do card na Web.
  botaoAcao: {
    minWidth: 104,
    borderRadius: radius.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
  },
  botaoVer: {
    backgroundColor: colors.surfaceAlt,
  },
  botaoVerTexto: {
    fontSize: typography.size.label,
    fontWeight: typography.weight.medium,
    color: colors.crust,
  },
  botaoEditar: {
    backgroundColor: colors.crust,
  },
  // Mesma cor de "excluir" da tela de visualização: fundo claro de custo e texto terracota.
  botaoExcluir: {
    backgroundColor: colors.costBg,
  },
  botaoExcluirTexto: {
    fontSize: typography.size.label,
    fontWeight: typography.weight.medium,
    color: colors.cost,
  },
  botaoEditarTexto: {
    fontSize: typography.size.label,
    fontWeight: typography.weight.medium,
    color: colors.textOnCrust,
  },
  cardPressed: {
    opacity: 0.85,
  },
  emojiWrap: {
    width: 48,
    height: 48,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  emoji: {
    fontSize: 24,
  },
  info: {
    flex: 1,
  },
  nome: {
    fontSize: typography.size.body,
    fontWeight: typography.weight.bold,
    color: colors.textPrimary,
  },
  categoria: {
    fontSize: typography.size.caption,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  linhaValores: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  custoTexto: {
    fontSize: typography.size.caption,
    color: colors.textSecondary,
  },
  custoValor: {
    color: colors.cost,
    fontWeight: typography.weight.medium,
  },
  vendaTexto: {
    fontSize: typography.size.caption,
    color: colors.textSecondary,
  },
  vendaValor: {
    color: colors.textPrimary,
    fontWeight: typography.weight.medium,
  },
  margemBadge: {
    alignItems: 'center',
    borderRadius: radius.sm,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    minWidth: 64,
  },
  margemValor: {
    fontSize: typography.size.h2,
    fontWeight: typography.weight.bold,
  },
  margemLabel: {
    fontSize: 9,
    color: colors.textSecondary,
  },
});
