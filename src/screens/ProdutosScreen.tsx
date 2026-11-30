import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  Pressable,
  SafeAreaView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { ProdutoCard } from '../components/ProdutoCard';
import { Carregando } from '../components/Carregando';
import { useIngredientes, useProdutos } from '../database/hooks';
import { colors, radius, spacing, typography, shadow } from '../theme/theme';

export function ProdutosScreen() {
  const router = useRouter();
  const produtos = useProdutos();
  const ingredientes = useIngredientes();
  const [busca, setBusca] = useState('');
  const [categoriaEscolhida, setCategoriaEscolhida] = useState('Todos');

  // As categorias vêm dos produtos salvos; mudam quando um produto é criado, editado ou excluído.
  const categorias = useMemo(
    () => ['Todos', ...Array.from(new Set((produtos ?? []).map((p) => p.categoria).filter(Boolean)))],
    [produtos]
  );
  // Se a categoria escolhida deixou de existir (ex.: o último produto dela foi excluído), volta para "Todos".
  const categoria = categorias.includes(categoriaEscolhida) ? categoriaEscolhida : 'Todos';

  const produtosFiltrados = useMemo(() => {
    return (produtos ?? []).filter((p) => {
      const combinaBusca = p.nome.toLowerCase().includes(busca.toLowerCase());
      const combinaCategoria = categoria === 'Todos' || p.categoria === categoria;
      return combinaBusca && combinaCategoria;
    });
  }, [produtos, busca, categoria]);

  if (!produtos || !ingredientes) return <Carregando />;

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Text style={styles.titulo}>Produtos</Text>
        <Pressable style={styles.botaoNovo} onPress={() => router.push('/produto/novo')}>
          <Text style={styles.botaoNovoTexto}>+ Novo</Text>
        </Pressable>
      </View>

      <TextInput
        style={styles.busca}
        placeholder="Buscar produto..."
        placeholderTextColor={colors.textSecondary}
        value={busca}
        onChangeText={setBusca}
      />

      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        data={categorias}
        keyExtractor={(item) => item}
        style={styles.filtrosLista}
        contentContainerStyle={styles.filtros}
        renderItem={({ item }) => {
          const ativo = item === categoria;
          return (
            <Pressable
              onPress={() => setCategoriaEscolhida(item)}
              style={[styles.filtroChip, ativo && styles.filtroChipAtivo]}
            >
              <Text style={[styles.filtroTexto, ativo && styles.filtroTextoAtivo]}>{item}</Text>
            </Pressable>
          );
        }}
      />

      <FlatList
        data={produtosFiltrados}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.lista}
        ListEmptyComponent={
          <View style={styles.vazio}>
            <Text style={styles.vazioTexto}>Nenhum produto encontrado.</Text>
            <Text style={styles.vazioSub}>Cadastre um produto para começar a acompanhar o lucro dele.</Text>
          </View>
        }
        renderItem={({ item }) => (
          <ProdutoCard
            produto={item}
            ingredientes={ingredientes}
            onVisualizar={() => router.push(`/produto/${item.id}`)}
            onEditar={() => router.push(`/produto/editar/${item.id}`)}
          />
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  titulo: {
    fontSize: typography.size.display,
    fontWeight: typography.weight.bold,
    color: colors.textPrimary,
  },
  botaoNovo: {
    backgroundColor: colors.crust,
    borderRadius: radius.pill,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  botaoNovoTexto: {
    color: colors.textOnCrust,
    fontWeight: typography.weight.medium,
    fontSize: typography.size.label,
  },
  busca: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    fontSize: typography.size.body,
    color: colors.textPrimary,
    borderWidth: 1,
    borderColor: colors.border,
  },
  // Na Web, a lista horizontal cresce na vertical e estica os chips; flexGrow: 0 mantém a altura do conteúdo.
  filtrosLista: {
    flexGrow: 0,
  },
  filtros: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.sm,
    alignItems: 'center',
  },
  filtroChip: {
    borderRadius: radius.pill,
    paddingVertical: spacing.xs + 2,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surfaceAlt,
  },
  filtroChipAtivo: {
    backgroundColor: colors.crust,
  },
  filtroTexto: {
    fontSize: typography.size.label,
    color: colors.textSecondary,
    fontWeight: typography.weight.medium,
  },
  filtroTextoAtivo: {
    color: colors.textOnCrust,
  },
  lista: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  vazio: {
    alignItems: 'center',
    marginTop: spacing.xxl,
    paddingHorizontal: spacing.lg,
  },
  vazioTexto: {
    fontSize: typography.size.h2,
    fontWeight: typography.weight.bold,
    color: colors.textPrimary,
  },
  vazioSub: {
    fontSize: typography.size.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
});
