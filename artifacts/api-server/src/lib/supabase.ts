import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error(
    'Missing Supabase environment variables: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required'
  );
}

/**
 * New-format Supabase keys (sb_secret_… / sb_publishable_…) are NOT JWTs.
 * supabase-js@2 sends them as both `apikey` and `Authorization: Bearer` by default,
 * but PostgREST rejects them in the Bearer position ("Expected 3 parts in JWT; got 4").
 *
 * Fix: strip `Authorization` when it contains the raw new-format key so only
 * the `apikey` header is sent. The Supabase API gateway reads `apikey`, exchanges
 * it for a JWT, and forwards the proper Authorization header to PostgREST.
 */
const isNewFormatKey = (key: string) =>
  key.startsWith('sb_publishable_') || key.startsWith('sb_secret_');

const gatewayFetch: typeof fetch = async (input, init) => {
  if (isNewFormatKey(supabaseServiceKey!)) {
    const headers = new Headers((init?.headers as HeadersInit | undefined) ?? {});
    // Remove raw key from Bearer — let the gateway supply a real JWT.
    if (headers.get('Authorization') === `Bearer ${supabaseServiceKey}`) {
      headers.delete('Authorization');
    }
    init = { ...(init ?? {}), headers };
  }
  return fetch(input, init);
};

export const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
  global: {
    fetch: gatewayFetch,
  },
});
