// 로그인 이후 화면 탐색. 사람이 실행한다: npm run explore:shop
// 선택자 이름은 사이트 스크립트의 data-test에서 확인했다. 로그인은 2번(standard_user, problem_user)만 한다.
async (page) => {
  const base = page.url(); // run.mjs가 대상 주소를 연 상태로 넘긴다
  const password = 'secret_sauce';
  const results = [];
  page.setDefaultTimeout(10000);

  const id = (name) => page.locator(`[data-test="${name}"]`);
  const text = async (name) => ((await id(name).count()) ? id(name).first().innerText() : null);
  const texts = (name) => id(name).allInnerTexts();
  const testIds = () =>
    page.evaluate(() => [
      ...new Set(
        [...document.querySelectorAll('[data-test]')].map((e) => e.getAttribute('data-test')),
      ),
    ]);

  // 한 구간이 실패해도 나머지 결과는 남긴다
  const explore = async (key, steps) => {
    try {
      results.push({ key, ...(await steps()) });
    } catch (error) {
      results.push({ key, url: page.url(), explorationError: String(error).slice(0, 300) });
    }
  };

  const login = async (username) => {
    await page.context().clearCookies();
    await page.goto(base);
    await page.evaluate(() => window.localStorage.clear());
    await id('username').fill(username);
    await id('password').fill(password);
    await id('login-button').click();
    await id('inventory-list').waitFor();
  };

  const product = async (scope) => ({
    name: await scope.locator('[data-test="inventory-item-name"]').innerText(),
    desc: await scope.locator('[data-test="inventory-item-desc"]').innerText(),
    price: await scope.locator('[data-test="inventory-item-price"]').innerText(),
    image: await scope.locator('img').first().getAttribute('src'),
  });
  const products = async () => {
    const list = [];
    for (const item of await id('inventory-item').all()) list.push(await product(item));
    return list;
  };

  // 장바구니를 비우고 지정한 상품만 담은 상태로 만든다
  const resetCart = async (slugs) => {
    await page.goto(`${base}inventory.html`);
    await page.evaluate(() => window.localStorage.clear());
    await page.reload();
    await id('inventory-list').waitFor();
    for (const slug of slugs) await id(`add-to-cart-${slug}`).click();
  };
  const two = ['sauce-labs-backpack', 'sauce-labs-bike-light'];

  const openCheckout = async () => {
    await id('shopping-cart-link').click();
    await id('checkout').click();
    await id('firstName').waitFor();
  };
  const fillInfo = async (first, last, postal) => {
    await id('firstName').fill(first);
    await id('lastName').fill(last);
    await id('postalCode').fill(postal);
    await id('continue').click();
  };

  await login('standard_user');

  await explore('inventory', async () => ({
    url: page.url(),
    products: await products(),
    testIds: await testIds(),
  }));

  for (const value of ['za', 'az', 'lohi', 'hilo']) {
    await explore(`sort-${value}`, async () => {
      await id('product-sort-container').selectOption(value);
      return {
        activeOption: await text('active-option'),
        names: await texts('inventory-item-name'),
        prices: await texts('inventory-item-price'),
      };
    });
  }

  await explore('item-detail', async () => {
    await resetCart([]);
    await id('inventory-item-name').first().click();
    await id('back-to-products').waitFor();
    const detail = {
      url: page.url(),
      product: {
        name: await text('inventory-item-name'),
        desc: await text('inventory-item-desc'),
        price: await text('inventory-item-price'),
        image: await page.locator('[data-test="inventory-item"] img').first().getAttribute('src'),
      },
      testIds: await testIds(),
    };
    await id('back-to-products').click();
    await id('inventory-list').waitFor();
    return { ...detail, backUrl: page.url() };
  });

  await explore('cart', async () => {
    await resetCart(two);
    const badge = await text('shopping-cart-badge');
    const inventoryTestIds = await testIds();
    await id('shopping-cart-link').click();
    await id('checkout').waitFor();
    const before = {
      url: page.url(),
      names: await texts('inventory-item-name'),
      quantities: await texts('item-quantity'),
      testIds: await testIds(),
    };
    await page.reload();
    await id('checkout').waitFor();
    return {
      badge,
      inventoryTestIds,
      ...before,
      afterReload: { names: await texts('inventory-item-name'), badge: await text('shopping-cart-badge') },
    };
  });

  await explore('checkout-info', async () => {
    await resetCart(two);
    await openCheckout();
    const url = page.url();
    const ids = await testIds();
    const errors = {};
    await fillInfo('', 'Kim', '12345');
    errors.firstName = await text('error');
    await fillInfo('Tester', '', '12345');
    errors.lastName = await text('error');
    await fillInfo('Tester', 'Kim', '');
    errors.postalCode = await text('error');
    await id('cancel').click();
    await id('checkout').waitFor();
    return {
      url,
      testIds: ids,
      errors,
      cancel: { url: page.url(), names: await texts('inventory-item-name') },
    };
  });

  const overview = async () => {
    await resetCart(two);
    await openCheckout();
    await fillInfo('Tester', 'Kim', '12345');
    await id('finish').waitFor();
  };

  await explore('checkout-overview', async () => {
    await overview();
    const info = {
      url: page.url(),
      names: await texts('inventory-item-name'),
      subtotal: await text('subtotal-label'),
      tax: await text('tax-label'),
      total: await text('total-label'),
      testIds: await testIds(),
    };
    await id('cancel').click();
    await id('inventory-list').waitFor();
    return { ...info, cancel: { url: page.url(), badge: await text('shopping-cart-badge') } };
  });

  await explore('checkout-complete', async () => {
    await overview();
    await id('finish').click();
    await id('complete-header').waitFor();
    const info = {
      url: page.url(),
      header: await text('complete-header'),
      body: await text('complete-text'),
      badge: await text('shopping-cart-badge'),
      testIds: await testIds(),
    };
    await id('shopping-cart-link').click();
    await id('checkout').waitFor();
    return { ...info, cartItemsAfter: await id('inventory-item').count() };
  });

  await explore('empty-cart-checkout', async () => {
    await resetCart([]);
    await id('shopping-cart-link').click();
    await id('checkout').click();
    // 차단되면 주소가 그대로이고, 진행되면 입력 칸이 나타난다
    await page
      .locator('[data-test="firstName"], [data-test="error"]')
      .first()
      .waitFor({ timeout: 5000 })
      .catch(() => {});
    return { url: page.url(), error: await text('error'), testIds: await testIds() };
  });

  await explore('problem-user', async () => {
    await login('problem_user');
    return { images: (await products()).map((p) => p.image) };
  });

  return results;
}
