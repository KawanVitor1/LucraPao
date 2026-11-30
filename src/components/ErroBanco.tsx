import React from 'react';
import { View, Text, StyleSheet, Pressable, Platform } from 'react-native';
import { Carregando } from './Carregando';
import { colors, radius, spacing, typography } from '../theme/theme';

const CHAVE_TENTATIVAS = 'lucrapao:tentativas-banco';
const MAX_TENTATIVAS = 3;

// Na Web o SQLite grava em arquivos que só uma página pode usar por vez. Ao atualizar a página (F5),
// o navegador às vezes ainda não soltou os arquivos da página antiga: o erro some em instantes.
function erroDeArquivoOcupado(erro: Error) {
  return /Access Handle|NoModificationAllowedError/i.test(erro.message);
}

function lerTentativas(): number {
  try {
    return Number(window.sessionStorage.getItem(CHAVE_TENTATIVAS) ?? 0) || 0;
  } catch {
    return MAX_TENTATIVAS; // sem sessionStorage não dá para contar: não tenta de novo
  }
}

/** Chame quando o banco abrir com sucesso, para as próximas atualizações de página começarem do zero. */
export function zerarTentativasDoBanco() {
  if (Platform.OS !== 'web') return;
  try {
    window.sessionStorage.removeItem(CHAVE_TENTATIVAS);
  } catch {}
}

interface ErroBancoProps {
  children: React.ReactNode;
}

interface ErroBancoState {
  erro: Error | null;
  tentandoDeNovo: boolean;
}

// Error boundary: se o banco não abrir, mostra uma mensagem em vez de uma tela em branco.
// Precisa ser classe porque o React só captura erros de renderização assim.
export class ErroBanco extends React.Component<ErroBancoProps, ErroBancoState> {
  state: ErroBancoState = { erro: null, tentandoDeNovo: false };

  static getDerivedStateFromError(erro: Error): Partial<ErroBancoState> {
    return { erro };
  }

  componentDidCatch(erro: Error) {
    if (Platform.OS !== 'web' || !erroDeArquivoOcupado(erro)) return;

    const tentativas = lerTentativas();
    if (tentativas >= MAX_TENTATIVAS) return;

    try {
      window.sessionStorage.setItem(CHAVE_TENTATIVAS, String(tentativas + 1));
    } catch {}
    this.setState({ tentandoDeNovo: true });
    setTimeout(() => window.location.reload(), 400 * (tentativas + 1));
  }

  tentarNovamente = () => {
    if (Platform.OS === 'web') {
      // Na Web o SQLite só reabre depois de recarregar a página. Zera o contador para tentar tudo de novo.
      zerarTentativasDoBanco();
      window.location.reload();
    } else {
      this.setState({ erro: null });
    }
  };

  render() {
    if (!this.state.erro) return this.props.children;
    if (this.state.tentandoDeNovo) return <Carregando />;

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
