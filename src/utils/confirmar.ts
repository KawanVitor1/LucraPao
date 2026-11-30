import { Alert, Platform } from 'react-native';

/**
 * Pergunta "tem certeza?" ao usuário. Devolve true se ele confirmar.
 * Alert.alert não funciona na Web, então lá usamos o confirm do navegador.
 */
export function confirmar(titulo: string, mensagem: string, textoConfirmar = 'Excluir'): Promise<boolean> {
  if (Platform.OS === 'web') {
    return Promise.resolve(window.confirm(`${titulo}\n\n${mensagem}`));
  }
  return new Promise((resolve) => {
    Alert.alert(
      titulo,
      mensagem,
      [
        { text: 'Cancelar', style: 'cancel', onPress: () => resolve(false) },
        { text: textoConfirmar, style: 'destructive', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) }
    );
  });
}
