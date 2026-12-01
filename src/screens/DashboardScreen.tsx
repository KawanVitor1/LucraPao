import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, SafeAreaView } from 'react-native';
import { StatCard } from '../components/StatCard';
import { ProdutoCard } from '../components/ProdutoCard';
import { Carregando } from '../components/Carregando';
import { useIngredientes, useProdutos } from '../database/hooks';
import { calcularCustoProduto, formatarMoeda } from '../utils/calculos';
import { colors, spacing, typography } from '../theme/theme';

export function DashboardScreen() {
  const produtos = useProdutos();
  const ingredientes = useIngredientes();

  // Em uma versão real, esses agregados viriam de vendas registradas no
  // período. Aqui simulamos assumindo o rendimento total de cada receita
  // como "produção do mês" para dar um número concreto na tela.
  const resumo = useMemo(() => {
    const total = { custoTotal: 0, receitaTotal: 0, lucroTotal: 0, semPrecoDeVenda: 0 };
    for (const produto of produtos ?? []) {
      const { custoUnitario, lucroUnitario } = calcularCustoProduto(produto, ingredientes ?? []);
      // Sem preço de venda não existe receita nem lucro. O produto fica fora dos três totais, para a conta
      // continuar fechando (lucro = receita − custo), e a tela avisa quantos ficaram de fora.
      if (lucroUnitario === null) {
        total.semPrecoDeVenda += 1;
        continue;
      }
      const unidadesProduzidas = produto.rendimento;
      total.custoTotal += custoUnitario * unidadesProduzidas;
      total.receitaTotal += produto.precoVenda * unidadesProduzidas;
      total.lucroTotal += lucroUnitario * unidadesProduzidas;
    }
    return total;
  }, [produtos, ingredientes]);

  // O destaque é o produto de maior margem entre os que têm preço de venda.
  const produtoMaisRentavel = useMemo(() => {
    let melhor: { nome: string; margem: number } | null = null;
    for (const produto of produtos ?? []) {
      const { margemLucro } = calcularCustoProduto(produto, ingredientes ?? []);
      if (margemLucro !== null && (melhor === null || margemLucro > melhor.margem)) {
        melhor = { nome: produto.nome, margem: margemLucro };
      }
    }
    return melhor;
  }, [produtos, ingredientes]);

  if (!produtos || !ingredientes) return <Carregando />;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.saudacao}>Olá! 👋</Text>
        <Text style={styles.titulo}>Como está o negócio hoje</Text>

        <View style={styles.statsRow}>
          <StatCard
            label="Lucro estimado"
            value={formatarMoeda(resumo.lucroTotal)}
            tone="profit"
            hint="produção atual"
          />
          <StatCard
            label="Custo total"
            value={formatarMoeda(resumo.custoTotal)}
            tone="cost"
            hint="ingredientes"
          />
        </View>

        <View style={styles.statsRow}>
          <StatCard label="Receita potencial" value={formatarMoeda(resumo.receitaTotal)} />
          <StatCard
            label="Produto destaque"
            value={produtoMaisRentavel?.nome ?? '—'}
            hint="maior margem de lucro"
          />
        </View>

        {resumo.semPrecoDeVenda > 0 && (
          <Text style={styles.nota}>
            {resumo.semPrecoDeVenda === 1
              ? '1 produto sem preço de venda ficou de fora dos totais.'
              : `${resumo.semPrecoDeVenda} produtos sem preço de venda ficaram de fora dos totais.`}
          </Text>
        )}

        <Text style={styles.secaoTitulo}>Seus produtos</Text>
        {produtos.length === 0 && (
          <Text style={styles.vazio}>
            Nenhum produto cadastrado ainda. Cadastre o primeiro na aba Produtos.
          </Text>
        )}
        {produtos.map((produto) => (
          <ProdutoCard key={produto.id} produto={produto} ingredientes={ingredientes} />
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  saudacao: {
    fontSize: typography.size.body,
    color: colors.textSecondary,
  },
  titulo: {
    fontSize: typography.size.display,
    fontWeight: typography.weight.bold,
    color: colors.textPrimary,
    marginBottom: spacing.lg,
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  nota: {
    fontSize: typography.size.label,
    color: colors.textSecondary,
  },
  vazio: {
    fontSize: typography.size.body,
    color: colors.textSecondary,
  },
  secaoTitulo: {
    fontSize: typography.size.h1,
    fontWeight: typography.weight.bold,
    color: colors.textPrimary,
    marginTop: spacing.lg,
    marginBottom: spacing.md,
  },
});
