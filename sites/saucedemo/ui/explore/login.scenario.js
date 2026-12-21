// 비밀번호를 제출하는 탐색. 사람이 실행한다: npm run explore:login
// 공개 데모 계정(로그인 화면에 게시된 값)으로 케이스마다 한 번씩만 시도한다.
async (page) => {
  const base = page.url(); // run.mjs가 대상 주소를 연 상태로 넘긴다
  const password = 'secret_sauce';
  const results = [];

  const testIds = () =>
    page.evaluate(() => [
      ...new Set(
        [...document.querySelectorAll('[data-test]')].map((e) => e.getAttribute('data-test')),
      ),
    ]);

  const settled = () =>
    page
      .locator('[data-test="error"], [data-test="inventory-list"], .inventory_list')
      .first()
      .waitFor({ timeout: 15000 });

  const record = async (id, extra = {}) => {
    const error = page.locator('[data-test="error"]');
    results.push({
      id,
      url: page.url(),
      error: (await error.count()) ? await error.innerText() : null,
      items: await page.locator('[data-test="inventory-item"]').count(),
      ...extra,
    });
  };

  const login = async (username, secret) => {
    await page.context().clearCookies();
    await page.goto(base);
    if (username) await page.locator('[data-test="username"]').fill(username);
    await page.locator('[data-test="password"]').fill(secret);
    await page.locator('[data-test="login-button"]').click();
    await settled();
  };

  // 한 케이스가 실패해도 나머지 결과는 남긴다
  const explore = async (id, steps) => {
    try {
      await steps();
    } catch (error) {
      results.push({ id, url: page.url(), explorationError: String(error).slice(0, 300) });
    }
  };

  await explore('LOGIN-01', async () => {
    await login('standard_user', password);
    await record('LOGIN-01', { testIds: await testIds() });
  });

  const rejected = [
    ['LOGIN-02', '', password],
    ['LOGIN-05', 'standard_user', 'wrong'],
    ['LOGIN-06', 'nobody', password],
    ['LOGIN-07a', 'Standard_user', password],
    ['LOGIN-07b', 'standard_user ', password],
    ['LOGIN-08', 'locked_out_user', password],
  ];
  for (const [id, username, secret] of rejected) {
    await explore(id, async () => {
      await login(username, secret);
      await record(id);
    });
  }

  await explore('LOGIN-10', async () => {
    await login('standard_user', password);
    await page.getByRole('button', { name: 'Open Menu' }).click();
    const logout = page.locator('[data-test="logout-sidebar-link"]');
    await logout.waitFor({ timeout: 15000 });
    const menuTestIds = await testIds();
    await logout.click();
    await page.locator('[data-test="login-button"]').waitFor({ timeout: 15000 });
    await record('LOGIN-10 after logout', { menuTestIds });
    await page.goBack();
    await settled();
    await record('LOGIN-10 after back');
  });

  return results;
}
