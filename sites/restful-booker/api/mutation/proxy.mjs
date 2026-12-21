// 테스트와 대상 서버 사이의 중계 프록시. defect가 있으면 요청이나 응답을 일부러 틀리게 만든다.
import { createServer } from 'node:http';

const SINGLE = /^\/booking\/\d+$/;
const WRITE = ['PUT', 'PATCH', 'DELETE'];
const DROPPED_HEADERS = ['host', 'connection', 'content-length', 'accept-encoding'];

export async function startProxy({ upstream, defect, account }) {
  let applied = 0;

  /** JSON 본문을 고친다. JSON이 아니면 그대로 둔다. */
  const rewrite = (buffer, change) => {
    try {
      const value = JSON.parse(buffer.toString('utf8'));
      if (!change(value)) return buffer;
      applied += 1;
      return Buffer.from(JSON.stringify(value));
    } catch {
      return buffer;
    }
  };

  async function handle(req, res) {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    let body = Buffer.concat(chunks);

    const url = new URL(req.url, upstream);
    const headers = { ...req.headers };
    for (const name of DROPPED_HEADERS) delete headers[name];
    const authorized = Boolean(headers.cookie || headers.authorization);

    // 결함: 인증 없는 수정·삭제를 통과시킨다
    if (defect === 'auth-bypass' && WRITE.includes(req.method) && !authorized) {
      const basic = Buffer.from(`${account.username}:${account.password}`).toString('base64');
      headers.authorization = `Basic ${basic}`;
      applied += 1;
    }

    // 결함: 부분 수정이 보내지 않은 필드까지 바꾼다
    if (defect === 'patch-side-effect' && req.method === 'PATCH') {
      body = rewrite(body, (data) => {
        if (data.lastname !== undefined) return false;
        data.lastname = 'Changed';
        return true;
      });
    }

    // 결함: 삭제하지 않고 성공했다고 답한다
    if (defect === 'delete-ignored' && req.method === 'DELETE' && authorized) {
      applied += 1;
      res.writeHead(201, { 'content-type': 'text/plain; charset=utf-8' });
      res.end('Created');
      return;
    }

    const response = await fetch(url, {
      method: req.method,
      headers,
      body: ['GET', 'HEAD'].includes(req.method) ? undefined : body,
    });
    let payload = Buffer.from(await response.arrayBuffer());
    const readsOne = req.method === 'GET' && SINGLE.test(url.pathname) && response.status === 200;
    const createsOne = req.method === 'POST' && url.pathname === '/booking' && response.status === 200;

    // 결함: 조회한 금액이 저장한 값과 다르다
    if (defect === 'get-price' && readsOne) {
      payload = rewrite(payload, (data) => {
        data.totalprice += 1;
        return true;
      });
    }

    // 결함: 금액이 문자열로 온다
    if (defect === 'price-string' && (readsOne || createsOne)) {
      payload = rewrite(payload, (data) => {
        const target = createsOne ? data.booking : data;
        target.totalprice = String(target.totalprice);
        return true;
      });
    }

    res.writeHead(response.status, {
      'content-type': response.headers.get('content-type') ?? 'text/plain',
    });
    res.end(payload);
  }

  const server = createServer((req, res) => {
    handle(req, res).catch((error) => {
      res.writeHead(502, { 'content-type': 'text/plain' });
      res.end(`proxy: ${error.message}`);
    });
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));

  return {
    url: `http://127.0.0.1:${server.address().port}`,
    applied: () => applied,
    close: () =>
      new Promise((resolve) => {
        server.closeAllConnections();
        server.close(resolve);
      }),
  };
}
