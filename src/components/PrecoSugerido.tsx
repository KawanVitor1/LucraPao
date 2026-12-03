import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable } from 'react-native';
import { calcularPrecoSugerido, formatarMoeda } from '../utils/calculos';
import { filtrarEntradaNumerica, lerQuantidade } from '../utils/unidades';
import { colors, radius, spacing, typography } from '../theme/theme';

interface PrecoSugeridoProps {
  custoUnitario: number;
  onUsar: (preco: number) => void;
}

/**
 * Faz a conta ao contrário da margem: o usuário diz que margem quer (ex.: 60%) e o app sugere o preço de venda
 * que a entrega, com base no custo por unidade. A margem digitada não é salva: é só uma ajuda para escolher o preço.
 */
export function PrecoSugerido({ custoUnitario, onUsar }: PrecoSugeridoProps) {
  const [margemTexto, setMargemTexto] = useState('');

  const margemPercentual = lerQuantidade(margemTexto);
  const sugerido =
    margemPercentual !== null ? calcularPrecoSugerido(custoUnitario, margemPercentual / 100) : null;

  let mensagem: string | null = null;
  if (margemPercentual !== null && margemPercentual >= 100) {
    mensagem = 'A margem precisa ser menor que 100%.';
  } else if (margemPercentual !== null && sugerido === null) {
    mensagem = 'Adicione ingredientes à receita para calcular o preço.';
  }

  return (
    <View style={styles.card}>
      <Text style={styles.titulo}>Preço sugerido</Text>
      <Text style={styles.dica}>
        Digite a margem de lucro que você quer e veja o preço de venda para chegar nela.
      </Text>

      <View style={styles.linha}>
        <TextInput
          style={styles.input}
          keyboardType="decimal-pad"
          placeholder="Ex.: 60"
          placeholderTextColor={colors.textSecondary}
          value={margemTexto}
          onChangeText={(texto) => setMargemTexto(filtrarEntradaNumerica(texto))}
          accessibilityLabel="Margem de lucro desejada, em porcentagem"
        />
        <Text style={styles.sufixo}>% de margem</Text>
      </View>

      {mensagem && <Text style={styles.mensagem}>{mensagem}</Text>}

      {sugerido !== null && (
        <View style={styles.resultado}>
          <Text style={styles.resultadoTexto}>
            Preço sugerido: <Text style={styles.resultadoValor}>{formatarMoeda(sugerido)}</Text>
          </Text>
          <Pressable
            style={styles.botao}
            onPress={() => onUsar(sugerido)}
            accessibilityRole="button"
          >
            <Text style={styles.botaoTexto}>Usar este preço</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginTop: spacing.md,
  },
  titulo: {
    fontSize: typography.size.h2,
    fontWeight: typography.weight.bold,
    color: colors.textPrimary,
  },
  dica: {
    fontSize: typography.size.label,
    color: colors.textSecondary,
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
  },
  linha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  input: {
    width: 96,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    fontSize: typography.size.body,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  sufixo: {
    fontSize: typography.size.body,
    color: colors.textSecondary,
  },
  mensagem: {
    fontSize: typography.size.label,
    color: colors.cost,
    marginTop: spacing.sm,
  },
  resultado: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  resultadoTexto: {
    fontSize: typography.size.body,
    color: colors.textSecondary,
  },
  resultadoValor: {
    fontSize: typography.size.h2,
    fontWeight: typography.weight.bold,
    color: colors.crust,
  },
  // Tamanho fixo (não estica na Web), como os outros botões do app.
  botao: {
    minWidth: 136,
    alignItems: 'center',
    backgroundColor: colors.crust,
    borderRadius: radius.sm,
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.lg,
  },
  botaoTexto: {
    fontSize: typography.size.label,
    fontWeight: typography.weight.medium,
    color: colors.textOnCrust,
  },
});
