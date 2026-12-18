// Cliente Supabase da FLUI (Fase B).
//
// Só a URL do projeto e a chave PÚBLICA (anon/publishable) entram aqui —
// elas são feitas para ficar visíveis no site. Quem protege os dados são as
// regras de acesso (RLS) do banco, em supabase/schema.sql. A chave secreta
// (service_role) e a senha do banco nunca aparecem no cliente.
//
// Sem as variáveis de ambiente, `supabase` é null e o site continua
// funcionando: a calculadora é livre e as áreas de conta mostram um aviso
// honesto de configuração pendente.

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ??
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined);

export const supabaseConfigurado = Boolean(url && anonKey);

export const supabase: SupabaseClient | null = supabaseConfigurado
  ? createClient(url as string, anonKey as string, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export const AVISO_SEM_SUPABASE =
  "A conta FLUI ainda está sendo configurada neste ambiente. A calculadora funciona normalmente; salvar projetos e relatos com login chega assim que a configuração terminar.";
