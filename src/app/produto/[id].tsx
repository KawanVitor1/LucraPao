import { useLocalSearchParams } from 'expo-router';
import { View, Text } from 'react-native';
import { Carregando } from '../../components/Carregando';
import { useProduto } from '../../database/hooks';
import { ProdutoDetalheScreen } from '../../screens/ProdutoDetalheScreen';

export default function VisualizarProdutoRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { produto, carregando } = useProduto(id);

  if (carregando) return <Carregando />;

  if (!produto) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Text>Produto não encontrado.</Text>
      </View>
    );
  }

  return <ProdutoDetalheScreen produto={produto} />;
}
