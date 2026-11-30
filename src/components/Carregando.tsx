import React from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { colors, spacing, typography } from '../theme/theme';

export function Carregando() {
  return (
    <View style={styles.container}>
      <ActivityIndicator color={colors.crust} />
      <Text style={styles.texto}>Carregando...</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    gap: spacing.sm,
  },
  texto: {
    fontSize: typography.size.body,
    color: colors.textSecondary,
  },
});
