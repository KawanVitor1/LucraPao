import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import type { CustoProduto } from '../types';
import {
  descreverItensIgnorados,
  formatarMoeda,
  formatarMoedaOuTraco,
  formatarMoedaPrecisa,
  formatarPercentual,
} from '../utils/calculos';
import { colors, radius, spacing, typography, shadow } from '../theme/theme';

interface ResumoCustoProps {
  custo: CustoProduto;
}

/** Cartão "Resumo de custo", igual no formulário e na visualização do produto. */
export function ResumoCusto({ custo }: ResumoCustoProps) {
  const semPrecoDeVenda = custo.lucroUnitario === null;
  const lucroPositivo = (custo.lucroUnitario ?? 0) >= 0;
  // Sem preço de venda não há lucro nem margem: o valor "—" fica em cinza, nem verde nem vermelho.
  const corDoLucro = semPrecoDeVenda ? colors.textSecondary : lucroPositivo ? colors.profit : colors.cost;

  return (
    <View style={styles.card}>
      <Text style={styles.titulo}>Resumo de custo</Text>
      {custo.outrosCustos > 0 && (
        <>
          <Linha label="Ingredientes" valor={formatarMoeda(custo.custoIngredientes)} />
          <Linha label="Outros custos" valor={formatarMoeda(custo.outrosCustos)} />
        </>
      )}
      <Linha label="Custo total da receita" valor={formatarMoeda(custo.custoTotalReceita)} />
      <Linha label="Custo por unidade" valor={formatarMoedaPrecisa(custo.custoUnitario)} />
      <View style={styles.divisor} />
      <Linha
        label="Lucro por unidade"
        valor={formatarMoedaOuTraco(custo.lucroUnitario)}
        destaque
        cor={corDoLucro}
      />
      <Linha
        label="Margem de lucro"
        valor={formatarPercentual(custo.margemLucro)}
        destaque
        cor={corDoLucro}
      />

      {semPrecoDeVenda && (
        <Text style={styles.aviso}>Informe o preço de venda para ver o lucro e a margem.</Text>
      )}
      {custo.itensIgnorados.length > 0 && (
        <Text style={[styles.aviso, styles.avisoCusto]}>
          Atenção: o custo está incompleto. Não entraram na conta:{' '}
          {descreverItensIgnorados(custo.itensIgnorados)}.
        </Text>
      )}
    </View>
  );
}

function Linha({
  label,
  valor,
  destaque,
  cor,
}: {
  label: string;
  valor: string;
  destaque?: boolean;
  cor?: string;
}) {
  return (
    <View style={styles.linha}>
      <Text style={styles.label}>{label}</Text>
      <Text style={[styles.valor, destaque && styles.valorDestaque, cor ? { color: cor } : undefined]}>
        {valor}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginTop: spacing.md,
    ...shadow.card,
  },
  titulo: {
    fontSize: typography.size.h2,
    fontWeight: typography.weight.bold,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  linha: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
  },
  label: {
    fontSize: typography.size.body,
    color: colors.textSecondary,
  },
  valor: {
    fontSize: typography.size.body,
    color: colors.textPrimary,
    fontWeight: typography.weight.medium,
  },
  valorDestaque: {
    fontSize: typography.size.h2,
    fontWeight: typography.weight.bold,
  },
  divisor: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.sm,
  },
  aviso: {
    fontSize: typography.size.label,
    color: colors.textSecondary,
    marginTop: spacing.sm,
  },
  avisoCusto: {
    color: colors.cost,
    fontWeight: typography.weight.medium,
  },
});
