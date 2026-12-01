import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  ScrollView,
  Pressable,
  SafeAreaView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { Carregando } from '../components/Carregando';
import { NovoIngredienteForm } from '../components/NovoIngredienteForm';
import { PrecoSugerido } from '../components/PrecoSugerido';
import { ResumoCusto } from '../components/ResumoCusto';
import { SeletorUnidade } from '../components/SeletorUnidade';
import { useIngredientesComRecarga } from '../database/hooks';
import {
  atualizarIngrediente,
  contarReceitasQueUsam,
  criarIngrediente,
  excluirIngrediente,
} from '../database/ingredientesRepository';
import { atualizarProduto, criarProduto, DadosProduto } from '../database/produtosRepository';
import { Ingrediente, ItemReceita, Produto, UnidadeMedida } from '../types';
import { calcularCustoProduto, formatarMoeda, melhorPreco } from '../utils/calculos';
import {
  converterQuantidade,
  filtrarEntradaNumerica,
  lerQuantidade,
  numeroParaCampo,
  rotuloUnidade,
  unidadesCompativeis,
} from '../utils/unidades';
import { colors, radius, spacing, typography } from '../theme/theme';

interface ProdutoFormScreenProps {
  produtoExistente?: Produto; // se vier preenchido, tela funciona como edição
}

export function ProdutoFormScreen({ produtoExistente }: ProdutoFormScreenProps) {
  const router = useRouter();
  const db = useSQLiteContext();
  const { ingredientes: ingredientesBanco, recarregar: recarregarIngredientes } =
    useIngredientesComRecarga();
  const todosIngredientes = ingredientesBanco ?? [];
  const [novoIngredienteAberto, setNovoIngredienteAberto] = useState(false);
  // Ingrediente personalizado que está sendo editado (e em quantas receitas salvas ele aparece).
  const [ingredienteEmEdicao, setIngredienteEmEdicao] = useState<{
    ingrediente: Ingrediente;
    receitas: number;
  } | null>(null);
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [nome, setNome] = useState(produtoExistente?.nome ?? '');
  const [categoria, setCategoria] = useState(produtoExistente?.categoria ?? '');
  // Rendimento e preço ficam como TEXTO enquanto o usuário digita (aceita vírgula: "12,50" e "0,5").
  const [rendimento, setRendimento] = useState(numeroParaCampo(produtoExistente?.rendimento ?? 1));
  const [precoVenda, setPrecoVenda] = useState(
    produtoExistente && produtoExistente.precoVenda > 0 ? numeroParaCampo(produtoExistente.precoVenda) : ''
  );
  const [outrosCustos, setOutrosCustos] = useState(
    produtoExistente && produtoExistente.outrosCustos > 0
      ? numeroParaCampo(produtoExistente.outrosCustos)
      : ''
  );
  const [itensReceita, setItensReceita] = useState<ItemReceita[]>(
    produtoExistente?.itensReceita ?? []
  );
  // O que o usuário digitou em cada campo de quantidade, por ingrediente. Fica como TEXTO (e não como
  // número) para dar para digitar "0," e "0,5" no meio do caminho sem o campo apagar o que foi digitado.
  const [quantidadesTexto, setQuantidadesTexto] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      (produtoExistente?.itensReceita ?? []).map((item) => [
        item.ingredienteId,
        item.quantidade > 0 ? numeroParaCampo(item.quantidade) : '',
      ])
    )
  );

  const produtoCalculado: Produto = useMemo(
    () => ({
      id: produtoExistente?.id ?? 'novo',
      nome,
      categoria,
      rendimento: lerQuantidade(rendimento) ?? 0,
      precoVenda: lerQuantidade(precoVenda) ?? 0,
      outrosCustos: lerQuantidade(outrosCustos) ?? 0,
      itensReceita,
      imagemEmoji: produtoExistente?.imagemEmoji ?? '🧁',
    }),
    [nome, categoria, rendimento, precoVenda, outrosCustos, itensReceita, produtoExistente]
  );

  const custo = calcularCustoProduto(produtoCalculado, todosIngredientes);

  function voltar() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/produtos');
    }
  }

  async function salvar() {
    if (salvando) return;
    if (!nome.trim()) {
      setErro('Informe o nome do produto.');
      return;
    }
    if (produtoCalculado.rendimento <= 0) {
      setErro('Informe quantas unidades a receita rende (maior que zero).');
      return;
    }
    // Campo preenchido mas que não é um número (ex.: "abc"): avisa em vez de salvar R$ 0,00 sem ninguém perceber.
    if (precoVenda.trim() !== '' && lerQuantidade(precoVenda) === null) {
      setErro('O preço de venda não é um número válido. Use, por exemplo, 12,50.');
      return;
    }
    if (outrosCustos.trim() !== '' && lerQuantidade(outrosCustos) === null) {
      setErro('Os outros custos não são um número válido. Use, por exemplo, 3,50.');
      return;
    }

    setSalvando(true);
    setErro(null);
    try {
      const dados: DadosProduto = {
        nome: nome.trim(),
        categoria: categoria.trim(),
        rendimento: produtoCalculado.rendimento,
        precoVenda: produtoCalculado.precoVenda,
        outrosCustos: produtoCalculado.outrosCustos,
        itensReceita,
        imagemEmoji: produtoCalculado.imagemEmoji,
      };
      if (produtoExistente) {
        await atualizarProduto(db, { ...dados, id: produtoExistente.id });
      } else {
        await criarProduto(db, dados);
      }
      voltar();
    } catch {
      setErro('Não foi possível salvar o produto. Tente novamente.');
      setSalvando(false);
    }
  }

  function adicionarIngrediente(ingrediente: Ingrediente) {
    if (itensReceita.some((i) => i.ingredienteId === ingrediente.id)) return;
    // Começa na unidade em que o ingrediente é comprado; o usuário pode trocar na própria linha.
    setItensReceita((atual) => [
      ...atual,
      { ingredienteId: ingrediente.id, quantidade: 0, unidade: ingrediente.unidade },
    ]);
  }

  function atualizarQuantidade(ingredienteId: string, textoDigitado: string) {
    const texto = filtrarEntradaNumerica(textoDigitado);
    setQuantidadesTexto((atual) => ({ ...atual, [ingredienteId]: texto }));
    const quantidade = lerQuantidade(texto) ?? 0;
    setItensReceita((atual) =>
      atual.map((item) => (item.ingredienteId === ingredienteId ? { ...item, quantidade } : item))
    );
  }

  // Trocar a unidade converte o valor já digitado (0,5 kg vira 500 g), para a quantidade continuar a mesma.
  function atualizarUnidade(ingredienteId: string, unidade: UnidadeMedida) {
    const item = itensReceita.find((i) => i.ingredienteId === ingredienteId);
    if (!item || item.unidade === unidade) return;

    const convertida = converterQuantidade(item.quantidade, item.unidade, unidade);
    const quantidade = convertida ?? item.quantidade;
    setItensReceita((atual) =>
      atual.map((i) => (i.ingredienteId === ingredienteId ? { ...i, unidade, quantidade } : i))
    );
    if (item.quantidade > 0) {
      setQuantidadesTexto((atual) => ({ ...atual, [ingredienteId]: numeroParaCampo(quantidade) }));
    }
  }

  function removerIngrediente(ingredienteId: string) {
    setItensReceita((atual) => atual.filter((i) => i.ingredienteId !== ingredienteId));
    setQuantidadesTexto((atual) => {
      const { [ingredienteId]: _removido, ...resto } = atual;
      return resto;
    });
  }

  // Depois de cadastrar um ingrediente novo: recarrega a lista (para ele existir nela) e já o coloca na receita.
  async function aoCriarIngrediente(ingrediente: Ingrediente) {
    await recarregarIngredientes();
    adicionarIngrediente(ingrediente);
    setNovoIngredienteAberto(false);
    mostrarMensagem(`Ingrediente "${ingrediente.nome}" adicionado.`);
  }

  function mostrarMensagem(texto: string) {
    setMensagem(texto);
    setTimeout(() => setMensagem(null), 4000);
  }

  // Qualquer ingrediente pode ser editado ou excluído; "Padrão" e "Personalizado" só indicam a origem dele.
  async function abrirEdicao(ingrediente: Ingrediente) {
    const receitas = await contarReceitasQueUsam(db, ingrediente.id);
    setNovoIngredienteAberto(false);
    setMensagem(null);
    setIngredienteEmEdicao({ ingrediente, receitas });
  }

  async function aoEditarIngrediente(ingrediente: Ingrediente) {
    await recarregarIngredientes();
    // Se a unidade mudou de natureza (só possível quando nenhuma receita salva usa o ingrediente),
    // os itens desta receita que ainda estão sendo montados passam para a unidade nova.
    setItensReceita((atual) =>
      atual.map((item) =>
        item.ingredienteId === ingrediente.id &&
        !unidadesCompativeis(ingrediente.unidade).includes(item.unidade)
          ? { ...item, unidade: ingrediente.unidade }
          : item
      )
    );
    setIngredienteEmEdicao(null);
    mostrarMensagem(`Ingrediente "${ingrediente.nome}" atualizado.`);
  }

  // Depois de excluir: recarrega a lista e tira o ingrediente da receita que está sendo montada, se estava nela.
  async function aoExcluirIngrediente(ingrediente: Ingrediente) {
    await recarregarIngredientes();
    setItensReceita((atual) => atual.filter((i) => i.ingredienteId !== ingrediente.id));
    setQuantidadesTexto((atual) => {
      const { [ingrediente.id]: _removido, ...resto } = atual;
      return resto;
    });
    setIngredienteEmEdicao(null);
    mostrarMensagem(`Ingrediente "${ingrediente.nome}" excluído.`);
  }

  const ingredientesDisponiveis = todosIngredientes.filter(
    (ing) => !itensReceita.some((item) => item.ingredienteId === ing.id)
  );

  if (!ingredientesBanco) return <Carregando />;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Pressable style={styles.botaoVoltar} onPress={voltar} hitSlop={8}>
          <Text style={styles.botaoVoltarTexto}>← Voltar</Text>
        </Pressable>

        <Text style={styles.titulo}>
          {produtoExistente ? 'Editar produto' : 'Novo produto'}
        </Text>

        <Campo label="Nome do produto">
          <TextInput
            style={styles.input}
            placeholder="Ex.: Bolo de cenoura"
            placeholderTextColor={colors.textSecondary}
            value={nome}
            onChangeText={setNome}
          />
        </Campo>

        <View style={styles.linhaDupla}>
          <Campo label="Categoria" flex={1}>
            <TextInput
              style={styles.input}
              placeholder="Ex.: Bolos"
              placeholderTextColor={colors.textSecondary}
              value={categoria}
              onChangeText={setCategoria}
            />
          </Campo>
          <Campo label="Rende (un.)" flex={1}>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={rendimento}
              onChangeText={(texto) => setRendimento(filtrarEntradaNumerica(texto))}
            />
          </Campo>
        </View>

        <Campo label="Preço de venda (por unidade)">
          <TextInput
            style={styles.input}
            keyboardType="decimal-pad"
            placeholder="R$ 0,00"
            placeholderTextColor={colors.textSecondary}
            value={precoVenda}
            onChangeText={(texto) => setPrecoVenda(filtrarEntradaNumerica(texto))}
          />
        </Campo>

        <Campo label="Outros custos da receita (R$)">
          <TextInput
            style={styles.input}
            keyboardType="decimal-pad"
            placeholder="R$ 0,00"
            placeholderTextColor={colors.textSecondary}
            value={outrosCustos}
            onChangeText={(texto) => setOutrosCustos(filtrarEntradaNumerica(texto))}
          />
          <Text style={styles.dicaCampo}>
            Embalagem, gás, mão de obra... Informe o valor da receita inteira (não por unidade); ele é
            somado ao custo dos ingredientes.
          </Text>
        </Campo>

        <Text style={styles.secaoTitulo}>Ingredientes da receita</Text>

        {itensReceita.length === 0 && (
          <Text style={styles.dica}>
            Adicione os ingredientes usados nessa receita para calcular o custo automaticamente.
          </Text>
        )}

        {itensReceita.map((item) => {
          const ingrediente = todosIngredientes.find((i) => i.id === item.ingredienteId);
          if (!ingrediente) return null;
          const preco = melhorPreco(ingrediente);
          return (
            <View key={item.ingredienteId} style={styles.linhaIngrediente}>
              <View style={styles.linhaTopo}>
                <View style={styles.ingredienteInfo}>
                  <Text style={styles.ingredienteNome}>{ingrediente.nome}</Text>
                  <Text style={styles.ingredientePreco}>
                    {preco
                      ? `${formatarMoeda(preco.preco)} / ${rotuloUnidade(ingrediente.unidade)}`
                      : 'sem preço cadastrado'}
                    {' · '}
                    <Text style={ingrediente.padrao ? undefined : styles.etiquetaPersonalizado}>
                      {ingrediente.padrao ? 'Padrão' : 'Personalizado'}
                    </Text>
                  </Text>
                </View>
                <Pressable
                  onPress={() => abrirEdicao(ingrediente)}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={`Editar ingrediente ${ingrediente.nome}`}
                >
                  <Text style={styles.editarTexto}>✎ Editar</Text>
                </Pressable>
                <Pressable
                  onPress={() => removerIngrediente(item.ingredienteId)}
                  hitSlop={8}
                  accessibilityLabel={`Remover ${ingrediente.nome}`}
                >
                  <Text style={styles.removerTexto}>✕</Text>
                </Pressable>
              </View>

              <View style={styles.linhaQuantidade}>
                <TextInput
                  style={styles.inputQuantidade}
                  keyboardType="decimal-pad"
                  placeholder="0"
                  placeholderTextColor={colors.textSecondary}
                  value={quantidadesTexto[item.ingredienteId] ?? ''}
                  onChangeText={(texto) => atualizarQuantidade(item.ingredienteId, texto)}
                />
                {/* Só oferece unidades da mesma natureza do ingrediente (kg/g, L/ml ou un), para nunca converter errado. */}
                <SeletorUnidade
                  opcoes={unidadesCompativeis(ingrediente.unidade)}
                  valor={item.unidade}
                  onChange={(unidade) => atualizarUnidade(item.ingredienteId, unidade)}
                />
              </View>
            </View>
          );
        })}

        <View style={styles.chipsWrap}>
          {ingredientesDisponiveis.map((ing) => (
            <View key={ing.id} style={styles.chipGrupo}>
              <Pressable style={styles.chipAdicionar} onPress={() => adicionarIngrediente(ing)}>
                <Text style={styles.chipAdicionarTexto}>+ {ing.nome}</Text>
              </Pressable>
              <Pressable
                style={styles.chipEditar}
                onPress={() => abrirEdicao(ing)}
                accessibilityRole="button"
                accessibilityLabel={`Editar ingrediente ${ing.nome}`}
              >
                <Text style={styles.chipEditarTexto}>✎</Text>
              </Pressable>
            </View>
          ))}
          {!novoIngredienteAberto && (
            <Pressable
              style={[styles.chipAdicionar, styles.chipNovoIngrediente]}
              onPress={() => {
                setIngredienteEmEdicao(null);
                setNovoIngredienteAberto(true);
              }}
            >
              <Text style={styles.chipNovoIngredienteTexto}>+ Novo ingrediente</Text>
            </Pressable>
          )}
        </View>

        {mensagem && <Text style={styles.mensagemSucesso}>{mensagem}</Text>}

        {novoIngredienteAberto && (
          <NovoIngredienteForm
            ingredientes={todosIngredientes}
            onSalvar={(dados) => criarIngrediente(db, dados)}
            onSalvo={aoCriarIngrediente}
            onCancelar={() => setNovoIngredienteAberto(false)}
          />
        )}

        {ingredienteEmEdicao && (
          <NovoIngredienteForm
            key={ingredienteEmEdicao.ingrediente.id}
            ingredientes={todosIngredientes}
            ingredienteExistente={ingredienteEmEdicao.ingrediente}
            receitasUsando={ingredienteEmEdicao.receitas}
            onSalvar={(dados) =>
              atualizarIngrediente(db, { ...dados, id: ingredienteEmEdicao.ingrediente.id })
            }
            onSalvo={aoEditarIngrediente}
            onExcluir={() => excluirIngrediente(db, ingredienteEmEdicao.ingrediente.id)}
            onExcluido={() => aoExcluirIngrediente(ingredienteEmEdicao.ingrediente)}
            onCancelar={() => setIngredienteEmEdicao(null)}
          />
        )}

        <ResumoCusto custo={custo} />
        <PrecoSugerido
          custoUnitario={custo.custoUnitario}
          onUsar={(preco) => setPrecoVenda(numeroParaCampo(preco))}
        />

        {erro && <Text style={styles.erro}>{erro}</Text>}

        <Pressable
          style={[styles.botaoSalvar, salvando && styles.botaoSalvarDesativado]}
          onPress={salvar}
          disabled={salvando}
        >
          <Text style={styles.botaoSalvarTexto}>{salvando ? 'Salvando...' : 'Salvar produto'}</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

function Campo({
  label,
  children,
  flex,
}: {
  label: string;
  children: React.ReactNode;
  flex?: number;
}) {
  return (
    <View style={[styles.campo, flex ? { flex } : undefined]}>
      <Text style={styles.label}>{label}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { padding: spacing.lg, paddingBottom: spacing.xxl },
  botaoVoltar: { alignSelf: 'flex-start', marginBottom: spacing.md },
  botaoVoltarTexto: {
    fontSize: typography.size.body,
    fontWeight: typography.weight.medium,
    color: colors.crust,
  },
  titulo: {
    fontSize: typography.size.display,
    fontWeight: typography.weight.bold,
    color: colors.textPrimary,
    marginBottom: spacing.lg,
  },
  campo: { marginBottom: spacing.md },
  linhaDupla: { flexDirection: 'row', gap: spacing.md },
  label: {
    fontSize: typography.size.label,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
    fontWeight: typography.weight.medium,
  },
  input: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    fontSize: typography.size.body,
    color: colors.textPrimary,
  },
  secaoTitulo: {
    fontSize: typography.size.h1,
    fontWeight: typography.weight.bold,
    color: colors.textPrimary,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  dica: {
    fontSize: typography.size.body,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  dicaCampo: {
    fontSize: typography.size.caption,
    color: colors.textSecondary,
    marginTop: spacing.xs + 2,
  },
  linhaIngrediente: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.sm + 2,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  linhaTopo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  linhaQuantidade: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  ingredienteInfo: { flex: 1 },
  ingredienteNome: {
    fontSize: typography.size.body,
    fontWeight: typography.weight.medium,
    color: colors.textPrimary,
  },
  ingredientePreco: {
    fontSize: typography.size.caption,
    color: colors.textSecondary,
  },
  inputQuantidade: {
    width: 88,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.sm,
    paddingVertical: spacing.xs + 2,
    paddingHorizontal: spacing.sm,
    textAlign: 'center',
    fontSize: typography.size.body,
    color: colors.textPrimary,
  },
  removerTexto: {
    color: colors.cost,
    fontSize: typography.size.body,
    paddingHorizontal: spacing.xs,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.xs,
    marginBottom: spacing.md,
  },
  chipAdicionar: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.pill,
    paddingVertical: spacing.xs + 2,
    paddingHorizontal: spacing.md,
  },
  chipAdicionarTexto: {
    fontSize: typography.size.label,
    color: colors.crust,
    fontWeight: typography.weight.medium,
  },
  chipGrupo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  // Lápis ao lado dos ingredientes personalizados (os padrão do sistema não têm).
  chipEditar: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.pill,
    paddingVertical: spacing.xs + 2,
    paddingHorizontal: spacing.sm + 2,
  },
  chipEditarTexto: {
    fontSize: typography.size.label,
    color: colors.crust,
    fontWeight: typography.weight.bold,
  },
  etiquetaPersonalizado: {
    color: colors.neutralInfo,
    fontWeight: typography.weight.medium,
  },
  editarTexto: {
    fontSize: typography.size.label,
    color: colors.crust,
    fontWeight: typography.weight.medium,
    paddingHorizontal: spacing.xs,
  },
  mensagemSucesso: {
    color: colors.profit,
    fontSize: typography.size.body,
    fontWeight: typography.weight.medium,
    marginBottom: spacing.md,
  },
  // Destaque do "novo ingrediente": contorno em vez de fundo cheio, para diferenciar dos ingredientes da lista.
  chipNovoIngrediente: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.crust,
  },
  chipNovoIngredienteTexto: {
    fontSize: typography.size.label,
    color: colors.crust,
    fontWeight: typography.weight.bold,
  },
  botaoSalvar: {
    backgroundColor: colors.crust,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  botaoSalvarDesativado: {
    opacity: 0.6,
  },
  erro: {
    color: colors.cost,
    fontSize: typography.size.body,
    marginTop: spacing.md,
  },
  botaoSalvarTexto: {
    color: colors.textOnCrust,
    fontSize: typography.size.body,
    fontWeight: typography.weight.bold,
  },
});
