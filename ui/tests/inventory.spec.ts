// 명세: ui/specs/inventory.md (승인 2026-12-14)
import { allProducts } from '../data/products';
import { LOGGED_OUT, PASSWORD, STANDARD_STATE, users } from '../data/users';
import { expect, test } from '../fixtures/test';

const namesAscending = allProducts.map((p) => p.name).sort();
const priceValue = (price: string) => Number(price.replace('$', ''));
const pricesAscending = allProducts.map((p) => p.price).sort((a, b) => priceValue(a) - priceValue(b));

test.describe('상품 목록', () => {
  test.use({ storageState: STANDARD_STATE });

  test.beforeEach(async ({ inventoryPage }) => {
    await inventoryPage.goto();
  });

  test('SORT-01 이름 A→Z 정렬', { tag: '@P2' }, async ({ inventoryPage }) => {
    // 기본값이 A→Z라서, 먼저 뒤집어야 선택이 동작했는지 알 수 있다
    await inventoryPage.sortBy('za');
    await expect(inventoryPage.names).toHaveText([...namesAscending].reverse());

    await inventoryPage.sortBy('az');
    await expect(inventoryPage.names).toHaveText(namesAscending);
  });

  test('SORT-02 이름 Z→A 정렬', { tag: '@P2' }, async ({ inventoryPage }) => {
    await inventoryPage.sortBy('za');

    await expect(inventoryPage.names).toHaveText([...namesAscending].reverse());
  });

  test('SORT-03 가격 낮은 순 정렬', { tag: '@P2' }, async ({ inventoryPage }) => {
    await inventoryPage.sortBy('lohi');

    // 가격이 같은 상품의 순서는 정해져 있지 않으므로 가격만 비교한다
    await expect(inventoryPage.prices).toHaveText(pricesAscending);
  });

  test('SORT-04 가격 높은 순 정렬', { tag: '@P2' }, async ({ inventoryPage }) => {
    await inventoryPage.sortBy('hilo');

    await expect(inventoryPage.prices).toHaveText([...pricesAscending].reverse());
  });

  test('ITEM-01 목록과 상세의 정보 일치', { tag: '@P2' }, async ({ inventoryPage, itemPage }) => {
    await expect(inventoryPage.items).toHaveCount(allProducts.length);

    for (const product of allProducts) {
      await test.step(product.name, async () => {
        const card = inventoryPage.card(product);
        const description = await card.getByTestId('inventory-item-desc').innerText();
        await expect(card.locator('img')).toHaveAttribute('src', /\S/);
        const image = await card.locator('img').getAttribute('src');

        await inventoryPage.open(product);
        // 상세로 바뀌기 전에는 목록의 이름 6개가 잡힌다. 그 상태의 strict 오류는 재시도되지 않는다
        await expect(itemPage.name).toHaveCount(1);
        await expect.soft(itemPage.name).toHaveText(product.name);
        await expect.soft(itemPage.description).toHaveText(description);
        await expect.soft(itemPage.price).toHaveText(product.price);
        await expect.soft(itemPage.image).toHaveAttribute('src', String(image));
        await itemPage.backToProducts();
      });
    }
  });
});

test.describe('problem_user', () => {
  test.use({ storageState: LOGGED_OUT });

  // 알려진 결함: 6개가 모두 같은 이미지다. 기대 결과는 문서대로 둔다.
  test(
    'ITEM-02 상품마다 이미지가 다름',
    { tag: ['@P2', '@known-defect'] },
    async ({ loginPage, inventoryPage }) => {
      await loginPage.goto();
      await loginPage.login(users.problem, PASSWORD);
      await expect(inventoryPage.images).toHaveCount(allProducts.length);

      const sources = await inventoryPage.images.evaluateAll((images) =>
        images.map((image) => image.getAttribute('src')),
      );

      expect(new Set(sources).size, '서로 다른 이미지 수').toBe(allProducts.length);
    },
  );
});
