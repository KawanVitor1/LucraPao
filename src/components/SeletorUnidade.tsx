import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import type { UnidadeMedida } from '../types';
import { rotuloUnidade } from '../utils/unidades';
import { colors, radius, spacing, typography } from '../theme/theme';

interface SeletorUnidadeProps {
  opcoes: UnidadeMedida[];
  valor: UnidadeMedida;
  onChange: (unidade: UnidadeMedida) => void;
}

/** Fileira de botões pequenos para escolher a unidade de medida (kg, g, L, ml, un). */
export function SeletorUnidade({ opcoes, valor, onChange }: SeletorUnidadeProps) {
  return (
    <View style={styles.linha}>
      {opcoes.map((unidade) => {
        const ativa = unidade === valor;
        return (
          <Pressable
            key={unidade}
            onPress={() => onChange(unidade)}
            accessibilityRole="button"
            aria-selected={ativa}
            style={[styles.pilula, ativa && styles.pilulaAtiva]}
          >
            <Text style={[styles.texto, ativa && styles.textoAtivo]}>{rotuloUnidade(unidade)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  linha: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs + 2,
  },
  // Tamanho fixo (não estica com a largura da tela), como os outros botões do app na Web.
  pilula: {
    minWidth: 44,
    alignItems: 'center',
    paddingVertical: spacing.xs + 2,
    paddingHorizontal: spacing.sm + 2,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
  },
  pilulaAtiva: {
    backgroundColor: colors.crust,
  },
  texto: {
    fontSize: typography.size.label,
    fontWeight: typography.weight.medium,
    color: colors.textSecondary,
  },
  textoAtivo: {
    color: colors.textOnCrust,
  },
});
