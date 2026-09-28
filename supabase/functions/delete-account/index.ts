/**
 * delete-account — FR15: a student deleting their own account.
 *
 * The one place the app deletes server data wholesale, and only because the
 * student asked for exactly that, with their PIN, from the screen that says
 * what goes. Everything else the app does leaves the server's copy alone.
 *
 * POST, with the student's own session. The session is checked with the auth
 * server, and the user it names — never an id in the body — is deleted with
 * the admin API. `app_user` references `auth.users` on delete cascade, and
 * everything the student owns cascades from `app_user`: pockets, months,
 * spends, rollovers, goals, lists, preferences, search log. Welfare requests
 * are not linked to anyone (20260928140000_welfare_unlinked.sql), so they are
 * not found and not deleted.
 *
 * Answers: 200 { deleted: true }; 401 without a valid session; 502 when the
 * admin call fails. The service-role key comes from the function's own
 * environment and never leaves it.
 */

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function answer(status: number, body: Record<string, unknown>): Response {
  return Response.json(body, { status, headers: CORS_HEADERS });
}

/** The caller's user id, checked with the auth server, or null. */
async function callerId(req: Request): Promise<string | null> {
  const authorization = req.headers.get('Authorization') ?? '';
  const apikey = req.headers.get('apikey') ?? Deno.env.get('SUPABASE_ANON_KEY') ?? '';
  const url = Deno.env.get('SUPABASE_URL');
  if (!authorization.startsWith('Bearer ') || url === undefined) return null;
  try {
    const response = await fetch(`${url}/auth/v1/user`, {
      headers: { Authorization: authorization, apikey },
      signal: AbortSignal.timeout(5_000),
    });
    if (!response.ok) return null;
    const user = (await response.json()) as { id?: unknown };
    return typeof user.id === 'string' ? user.id : null;
  } catch {
    return null;
  }
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS_HEADERS });
  if (req.method !== 'POST') return answer(405, { reason: 'Use POST.' });

  const userId = await callerId(req);
  if (userId === null) return answer(401, { reason: 'Sign in to delete your account.' });

  const url = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (url === undefined || serviceKey === undefined) {
    return answer(502, { reason: 'The server is not set up to delete accounts.' });
  }

  try {
    const response = await fetch(`${url}/auth/v1/admin/users/${userId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${serviceKey}`, apikey: serviceKey },
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      return answer(502, { reason: `The account could not be deleted (${response.status}).` });
    }
  } catch {
    return answer(502, { reason: 'The account could not be deleted.' });
  }
  return answer(200, { deleted: true });
});
