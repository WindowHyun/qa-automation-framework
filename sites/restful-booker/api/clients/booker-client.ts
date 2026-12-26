import type { APIRequestContext } from '@playwright/test';

export type Auth = { token: string } | { basic: { username: string; password: string } };

export interface ApiResult {
  status: number;
  /** JSON이면 해석한 값, 아니면 글자 */
  body: unknown;
}

interface SendOptions {
  data?: unknown;
  params?: Record<string, string>;
  auth?: Auth;
}

/** 기록에 남길 때 토큰과 비밀번호를 가린다. */
const mask = (value: unknown) =>
  JSON.stringify(value, (key, item: unknown) => (['token', 'password'].includes(key) ? '***' : item));

function authHeaders(auth?: Auth): Record<string, string> {
  if (!auth) return {};
  if ('token' in auth) return { Cookie: `token=${auth.token}` };
  const { username, password } = auth.basic;
  return { Authorization: `Basic ${Buffer.from(`${username}:${password}`).toString('base64')}` };
}

/** API 호출만 담당한다. 검증은 테스트에 둔다. */
export class BookerClient {
  constructor(
    private readonly request: APIRequestContext,
    private readonly log: string[] = [],
  ) {}

  ping = () => this.send('GET', '/ping');
  createToken = (data: unknown) => this.send('POST', '/auth', { data });
  create = (data: unknown) => this.send('POST', '/booking', { data });
  get = (id: number) => this.send('GET', `/booking/${id}`);
  list = (params?: Record<string, string>) => this.send('GET', '/booking', { params });
  put = (id: number, data: unknown, auth?: Auth) => this.send('PUT', `/booking/${id}`, { data, auth });
  patch = (id: number, data: unknown, auth?: Auth) =>
    this.send('PATCH', `/booking/${id}`, { data, auth });
  delete = (id: number, auth?: Auth) => this.send('DELETE', `/booking/${id}`, { auth });

  private async send(method: string, path: string, options: SendOptions = {}): Promise<ApiResult> {
    const { data, params, auth } = options;
    const query = params ? `?${new URLSearchParams(params).toString()}` : '';
    const authKind = !auth ? '없음' : 'token' in auth ? '쿠키 토큰' : 'Basic';

    this.log.push(`${method} ${path}${query} (인증: ${authKind})`);
    if (data !== undefined) this.log.push(`  요청: ${mask(data)}`);

    let status: number;
    let text: string;
    try {
      const response = await this.request.fetch(path, {
        method,
        data,
        params,
        headers: authHeaders(auth),
      });
      status = response.status();
      text = await response.text();
    } catch (error) {
      // 원래 오류의 호출 기록에는 토큰 헤더가 그대로 들어 있어 첫 줄만 남긴다
      const reason = error instanceof Error ? error.message.split('\n')[0] : String(error);
      this.log.push(`  요청 실패: ${reason}`);
      throw new Error(`${method} ${path} 요청 실패: ${reason}`);
    }

    let body: unknown = text;
    try {
      body = JSON.parse(text);
    } catch {
      // JSON이 아니면 글자 그대로 둔다
    }

    const shown = Array.isArray(body) ? { count: body.length, first: body.slice(0, 3) } : body;
    this.log.push(`  응답: ${status} ${mask(shown)}`);
    return { status, body };
  }
}
