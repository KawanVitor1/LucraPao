import React from 'react';
import { View, Text, StyleSheet, Pressable, Platform } from 'react-native';
import { colors, radius, spacing, typography } from '../theme/theme';

interface ErroBancoProps {
  children: React.ReactNode;
}

interface ErroBancoState {
  erro: Error | null;
}

// Error boundary: se o banco não abrir, mostra uma mensagem em vez de uma tela em branco.
// Precisa ser classe porque o React só captura erros de renderização assim.
export class ErroBanco extends React.Component<ErroBancoProps, ErroBancoState> {
  state: ErroBancoState = { erro: null };

  static getDerivedStateFromError(erro: Error): ErroBancoState {
    return { erro };
  }

  tentarNovamente = () => {
    if (Platform.OS === 'web') {
      // Na Web o SQLite só reabre depois de recarregar a página.
      window.location.reload();
    } else {
      this.setState({ erro: null });
    }
  };

  render() {
    if (!this.state.erro) return this.props.children;

    return (
      <View style={styles.container}>
        <Text style={styles.titulo}>Não foi possível abrir o banco de dados</Text>
        <Text style={styles.texto}>
          Se o LucraPão estiver aberto em outra aba ou janela, feche-a e tente novamente.
        </Text>
        <Pressable style={styles.botao} onPress={this.tentarNovamente}>
          <Text style={styles.botaoTexto}>Tentar novamente</Text>
        </Pressable>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    gap: spacing.md,
    backgroundColor: colors.background,
  },
  titulo: {
    fontSize: typography.size.h2,
    fontWeight: typography.weight.bold,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  texto: {
    fontSize: typography.size.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  botao: {
    backgroundColor: colors.crust,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  botaoTexto: {
    color: colors.textOnCrust,
    fontSize: typography.size.body,
    fontWeight: typography.weight.bold,
  },
});
