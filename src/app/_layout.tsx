import { useCallback, useState } from 'react';
import { Stack } from 'expo-router';
import { SQLiteProvider, type SQLiteDatabase } from 'expo-sqlite';
import { Carregando } from '../components/Carregando';
import { ErroBanco, zerarTentativasDoBanco } from '../components/ErroBanco';
import { migrarBanco, NOME_BANCO } from '../database/migrations';

// Abre o banco uma vez para o app inteiro. As telas acessam com useSQLiteContext()
// (direto ou pelos hooks de src/database/hooks.ts).
export default function RootLayout() {
  const [pronto, setPronto] = useState(false);

  // useCallback mantém a mesma função entre renders: o SQLiteProvider reabre o banco se `onInit` mudar.
  const iniciarBanco = useCallback(async (db: SQLiteDatabase) => {
    await migrarBanco(db);
    zerarTentativasDoBanco();
    setPronto(true);
  }, []);

  // O SQLiteProvider não mostra nada até o banco abrir; por isso o "Carregando" fica por fora dele.
  return (
    <ErroBanco>
      {!pronto && <Carregando />}
      <SQLiteProvider databaseName={NOME_BANCO} onInit={iniciarBanco}>
        {/* Stack mantém as abas montadas por baixo das telas de produto, então ao voltar você cai na mesma aba. */}
        <Stack screenOptions={{ headerShown: false }} />
      </SQLiteProvider>
    </ErroBanco>
  );
}
