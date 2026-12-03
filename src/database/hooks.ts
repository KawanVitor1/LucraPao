import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import type { Ingrediente, Produto } from '../types';
import { listarIngredientes } from './ingredientesRepository';
import { buscarProduto, listarProdutos } from './produtosRepository';

// Os hooks devolvem `null` enquanto carregam. Assim a tela diferencia
// "ainda carregando" de "carregou e não há nada" (lista vazia).

/**
 * Todos os produtos e uma função para recarregá-los (ex.: depois de excluir um).
 * Recarrega também toda vez que a tela volta a ficar em foco.
 */
export function useProdutosComRecarga(): {
  produtos: Produto[] | null;
  recarregar: () => Promise<void>;
} {
  const db = useSQLiteContext();
  const [produtos, setProdutos] = useState<Produto[] | null>(null);

  const recarregar = useCallback(async () => {
    setProdutos(await listarProdutos(db));
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      let ativo = true;
      listarProdutos(db).then((lista) => {
        if (ativo) setProdutos(lista);
      });
      return () => {
        ativo = false;
      };
    }, [db])
  );

  return { produtos, recarregar };
}

/** Todos os produtos. Recarrega toda vez que a tela volta a ficar em foco. */
export function useProdutos(): Produto[] | null {
  return useProdutosComRecarga().produtos;
}

/**
 * Um produto pelo id. Recarrega quando a tela volta ao foco (ex.: voltar da edição para a visualização).
 * `produto` é null enquanto carrega ou se não existir; use `carregando` para diferenciar.
 */
export function useProduto(id: string | undefined): { produto: Produto | null; carregando: boolean } {
  const db = useSQLiteContext();
  const [estado, setEstado] = useState<{ produto: Produto | null; carregando: boolean }>({
    produto: null,
    carregando: true,
  });

  useFocusEffect(
    useCallback(() => {
      let ativo = true;
      if (!id) {
        setEstado({ produto: null, carregando: false });
        return;
      }
      buscarProduto(db, id).then((produto) => {
        if (ativo) setEstado({ produto, carregando: false });
      });
      return () => {
        ativo = false;
      };
    }, [db, id])
  );

  return estado;
}

/** Todos os ingredientes (com preços por fornecedor) e uma função para recarregá-los (ex.: depois de cadastrar um novo). */
export function useIngredientesComRecarga(): {
  ingredientes: Ingrediente[] | null;
  recarregar: () => Promise<void>;
} {
  const db = useSQLiteContext();
  const [ingredientes, setIngredientes] = useState<Ingrediente[] | null>(null);

  const recarregar = useCallback(async () => {
    setIngredientes(await listarIngredientes(db));
  }, [db]);

  // Recarrega quando a tela volta ao foco, para refletir ingredientes editados em outra tela.
  useFocusEffect(
    useCallback(() => {
      let ativo = true;
      listarIngredientes(db).then((lista) => {
        if (ativo) setIngredientes(lista);
      });
      return () => {
        ativo = false;
      };
    }, [db])
  );

  return { ingredientes, recarregar };
}

/** Todos os ingredientes (com preços por fornecedor). */
export function useIngredientes(): Ingrediente[] | null {
  return useIngredientesComRecarga().ingredientes;
}
