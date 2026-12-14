// 비밀번호를 쓰지 않는 탐색: LOGIN-03, 04, 09
async (page) => {
  const base = page.url(); // run.mjs가 대상 주소를 연 상태로 넘긴다
  const results = [];

  const record = async (id) => {
    const error = page.locator('[data-test="error"]');
    await error.waitFor({ timeout: 15000 });
    results.push({ id, url: page.url(), error: await error.innerText() });
  };

  await page.goto(base);
  await page.locator('[data-test="login-button"]').click();
  await record('LOGIN-04');

  await page.goto(base);
  await page.locator('[data-test="username"]').fill('standard_user');
  await page.locator('[data-test="login-button"]').click();
  await record('LOGIN-03');

  await page.context().clearCookies();
  await page.goto(`${base}inventory.html`);
  await record('LOGIN-09');

  return results;
}
