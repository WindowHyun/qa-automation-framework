// standard_user로 한 번 로그인해 상태를 저장한다. 장바구니·주문 테스트가 재사용한다.
// 사이트의 로그인 쿠키는 10분 뒤 만료되므로 실행할 때마다 새로 만든다.
import { expect, test as setup } from '@playwright/test';
import { PASSWORD, STANDARD_STATE, users } from '../data/users';
import { LoginPage } from '../pages/LoginPage';

setup('SETUP-01 standard_user 로그인 상태 저장', async ({ page }) => {
  const loginPage = new LoginPage(page);

  await loginPage.goto();
  await loginPage.login(users.standard, PASSWORD);
  await expect(page).toHaveURL('/inventory.html');

  await page.context().storageState({ path: STANDARD_STATE });
});
