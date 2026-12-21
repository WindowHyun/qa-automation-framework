// 명세: ui/specs/cart.md (승인 2026-12-14)
import { allProducts, products } from '../data/products';
import { STANDARD_STATE } from '../data/users';
import { expect, test } from '../fixtures/test';

const { backpack, bikeLight } = products;

test.use({ storageState: STANDARD_STATE });

test.beforeEach(async ({ inventoryPage }) => {
  await inventoryPage.goto();
});

test('CART-01 상품 1개 담기', { tag: '@P1' }, async ({ inventoryPage, header }) => {
  await inventoryPage.addToCart(backpack);

  await expect(header.cartBadge).toHaveText('1');
  await expect(inventoryPage.removeButton(backpack)).toHaveText('Remove');
});

test('CART-02 전체 상품 담기', { tag: '@P2' }, async ({ inventoryPage, header, cartPage }) => {
  await inventoryPage.addToCart(...allProducts);
  await expect(header.cartBadge).toHaveText('6');

  await header.openCart();

  await expect(cartPage.items).toHaveCount(6);
});

test('CART-03 목록에서 삭제', { tag: '@P1' }, async ({ inventoryPage, header }) => {
  await inventoryPage.addToCart(backpack);
  await expect(header.cartBadge).toHaveText('1');

  await inventoryPage.remove(backpack);

  await expect(header.cartBadge).toHaveCount(0);
});

test('CART-04 장바구니에서 삭제', { tag: '@P1' }, async ({ inventoryPage, header, cartPage }) => {
  await inventoryPage.addToCart(backpack, bikeLight);
  await header.openCart();
  await expect(cartPage.items).toHaveCount(2);

  await cartPage.remove(backpack);

  await expect(cartPage.names).toHaveText([bikeLight.name]);
  await expect(header.cartBadge).toHaveText('1');
});

test('CART-05 새로고침 후 유지', { tag: '@P2' }, async ({ page, inventoryPage, header, cartPage }) => {
  await inventoryPage.addToCart(backpack, bikeLight);
  await header.openCart();
  await expect(cartPage.names).toHaveText([backpack.name, bikeLight.name]);

  await page.reload();

  await expect(cartPage.names).toHaveText([backpack.name, bikeLight.name]);
  await expect(header.cartBadge).toHaveText('2');
});

test(
  'CART-06 화면 이동 후 유지',
  { tag: '@P2' },
  async ({ inventoryPage, itemPage, header, cartPage }) => {
    await inventoryPage.addToCart(backpack);

    await inventoryPage.open(backpack);
    // 상세로 바뀌기 전에는 목록의 이름 6개가 잡힌다. 그 상태의 strict 오류는 재시도되지 않는다
    await expect(itemPage.name).toHaveCount(1);
    await expect(itemPage.name).toHaveText(backpack.name);
    await itemPage.backToProducts();
    await header.openCart();

    await expect(cartPage.names).toHaveText([backpack.name]);
    await expect(cartPage.quantities).toHaveText(['1']);
  },
);
