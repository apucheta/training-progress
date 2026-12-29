import { InjectionToken } from '@angular/core';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { supabaseConfig } from '../../config/supabase.config';

export const SUPABASE_CLIENT = new InjectionToken<SupabaseClient>('SUPABASE_CLIENT', {
  providedIn: 'root',
  factory: () => createClient(supabaseConfig.url, supabaseConfig.publishableKey),
});

const KNOWN_ERRORS: { pattern: RegExp; message: string }[] = [
  { pattern: /invalid login credentials/i, message: 'El email o la contraseña no son correctos.' },
  {
    pattern: /failed to fetch|networkerror|load failed/i,
    message: 'No se pudo conectar. Revisar el acceso a internet y probar de nuevo.',
  },
];

const UNKNOWN_ERROR = 'No se pudo completar. Probar de nuevo.';

export const throwOnError = ({ error }: { error: { message: string } | null }): void => {
  if (!error) return;
  const known = KNOWN_ERRORS.find(({ pattern }) => pattern.test(error.message));
  if (!known) console.error(error);
  throw new Error(known?.message ?? UNKNOWN_ERROR, { cause: error });
};
