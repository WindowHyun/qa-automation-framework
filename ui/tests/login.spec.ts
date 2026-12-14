// 명세: ui/specs/login.md (승인 2026-12-14)
import type { Page } from '@playwright/test';
import { loginError } from '../data/messages';
import { PASSWORD, users } from '../data/users';
import { expect, test } from '../fixtures/test';
import type { LoginPage } from '../pages/LoginPage';

/** 거부: 오류 문구가 표시되고 로그인 화면에 머문다. */
async function expectRejected(page: Page, loginPage: LoginPage, message: string) {
  await expect(loginPage.errorMessage).toHaveText(message);
  await expect(page).toHaveURL('/');
}

test('LOGIN-01 정상 로그인', { tag: '@P1' }, async ({ page, loginPage, inventoryPage }) => {
  await loginPage.goto();
  await loginPage.login(users.standard, PASSWORD);

  await expect(page).toHaveURL('/inventory.html');
  await expect(inventoryPage.items).toHaveCount(6);
});

const rejectedCases = [
  {
    title: 'LOGIN-02 아이디 미입력',
    tag: '@P1',
    username: '',
    password: PASSWORD,
    message: loginError.usernameRequired,
  },
  {
    title: 'LOGIN-03 비밀번호 미입력',
    tag: '@P1',
    username: users.standard,
    password: '',
    message: loginError.passwordRequired,
  },
  {
    title: 'LOGIN-04 둘 다 미입력이면 아이디 오류가 먼저 표시',
    tag: '@P2',
    username: '',
    password: '',
    message: loginError.usernameRequired,
  },
  {
    title: 'LOGIN-05 틀린 비밀번호',
    tag: '@P1',
    username: users.standard,
    password: 'wrong',
    message: loginError.invalidCredentials,
  },
  {
    // LOGIN-05와 같은 문구여야 계정 존재 여부가 드러나지 않는다
    title: 'LOGIN-06 없는 아이디',
    tag: '@P1',
    username: 'nobody',
    password: PASSWORD,
    message: loginError.invalidCredentials,
  },
  {
    title: 'LOGIN-07a 대소문자가 다른 아이디',
    tag: '@P2',
    username: 'Standard_user',
    password: PASSWORD,
    message: loginError.invalidCredentials,
  },
  {
    title: 'LOGIN-07b 뒤에 공백이 있는 아이디',
    tag: '@P2',
    username: `${users.standard} `,
    password: PASSWORD,
    message: loginError.invalidCredentials,
  },
  {
    title: 'LOGIN-08 잠긴 계정',
    tag: '@P1',
    username: users.lockedOut,
    password: PASSWORD,
    message: loginError.lockedOut,
  },
];

for (const { title, tag, username, password, message } of rejectedCases) {
  // 태그는 위 표의 문자열이다. 린트 규칙은 변수를 해석하지 못해 이 줄만 예외로 둔다.
  // eslint-disable-next-line playwright/valid-test-tags
  test(title, { tag }, async ({ page, loginPage }) => {
    await loginPage.goto();
    await loginPage.login(username, password);

    await expectRejected(page, loginPage, message);
  });
}

test('LOGIN-09 비로그인 직접 접근', { tag: '@P1' }, async ({ page, loginPage }) => {
  await page.goto('/inventory.html');

  await expectRejected(page, loginPage, loginError.accessDenied);
  await expect(loginPage.loginButton).toBeVisible();
});

test(
  'LOGIN-10 로그아웃 후 뒤로가기',
  { tag: '@P2' },
  async ({ page, loginPage, inventoryPage }) => {
    await loginPage.goto();
    await loginPage.login(users.standard, PASSWORD);
    await expect(page).toHaveURL('/inventory.html');

    await inventoryPage.logout();
    await expect(loginPage.loginButton).toBeVisible();

    await page.goBack();
    // 뒤로가기 전의 화면을 보고 통과하지 않도록, 다시 그려질 때까지(렌더 두 프레임) 기다린다
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    );

    await expect(loginPage.loginButton).toBeVisible();
    await expect(inventoryPage.items).toHaveCount(0);
  },
);
