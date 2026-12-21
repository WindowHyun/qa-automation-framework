// 명세: api/specs/auth.md
import { account } from '../../data/account';
import { expect, test } from '../../fixtures/test';
import { tokenSchema } from '../../schemas/booking';
import { expectNoToken, expectSchema } from '../../support/assertions';

test('PING-01 서버 상태', { tag: '@P1' }, async ({ api }) => {
  const result = await api.ping();
  expect(result.status).toBe(201);
});

test('AUTH-01 토큰 발급', { tag: '@P1' }, async ({ api }) => {
  const result = await api.createToken(account);
  expect(result.status).toBe(200);
  expectSchema(tokenSchema, result.body);
});

const rejected = [
  { id: 'AUTH-02', name: '틀린 비밀번호', data: { username: account.username, password: 'wrong' } },
  { id: 'AUTH-03', name: '틀린 아이디', data: { username: 'user', password: account.password } },
];

for (const { id, name, data } of rejected) {
  test(`${id} ${name}`, { tag: '@P1' }, async ({ api }) => {
    const result = await api.createToken(data);
    expect(result.status).toBe(200);
    expectNoToken(result.body);
    // 문구가 담기는 필드 이름은 확인하지 않았으므로 본문 전체에서 찾는다
    expect(JSON.stringify(result.body)).toContain('Bad credentials');
  });
}

const incomplete = [
  { id: 'AUTH-04a', name: 'username만', data: { username: account.username } },
  { id: 'AUTH-04b', name: 'password만', data: { password: account.password } },
  { id: 'AUTH-04c', name: '빈 본문', data: {} },
];

for (const { id, name, data } of incomplete) {
  test(`${id} 필드 누락: ${name}`, { tag: '@P2' }, async ({ api }) => {
    const result = await api.createToken(data);
    // 문서에 상태 코드가 없어 판정하지 않고 리포트에 남긴다
    test.info().annotations.push({ type: 'status', description: String(result.status) });
    expectNoToken(result.body);
  });
}
