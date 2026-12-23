import { createClient } from '@supabase/supabase-js';

export interface RecordedRequest {
  method: string;
  path: string;
  query: URLSearchParams;
  prefer: string;
  body: unknown;
}

export type MockReply = { status?: number; body?: unknown };

export const createMockSupabase = (reply: (request: RecordedRequest) => MockReply) => {
  const requests: RecordedRequest[] = [];
  const fetchMock = async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const url = new URL(input instanceof Request ? input.url : input.toString());
    const request: RecordedRequest = {
      method: init.method ?? 'GET',
      path: url.pathname,
      query: url.searchParams,
      prefer: new Headers(init.headers).get('prefer') ?? '',
      body: typeof init.body === 'string' ? JSON.parse(init.body) : init.body,
    };
    requests.push(request);
    const { status = 200, body = [] } = reply(request);
    return new Response(status === 204 ? null : JSON.stringify(body), {
      status,
      headers: { 'content-type': 'application/json' },
    });
  };
  const client = createClient('https://backend.test', 'publishable-key', {
    global: { fetch: fetchMock },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return { client, requests };
};
