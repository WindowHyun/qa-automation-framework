// 명세: ui/specs/checkout.md (승인 2026-12-14)
import { buyer } from '../data/buyer';
import { checkoutError, ORDER_COMPLETE, orderSummary } from '../data/messages';
import { products } from '../data/products';
import { STANDARD_STATE } from '../data/users';
import { expect, test } from '../fixtures/test';
import { waitForRender } from '../support/render';

const { backpack, bikeLight } = products;

test.use({ storageState: STANDARD_STATE });

test.beforeEach(async ({ inventoryPage }) => {
  await inventoryPage.goto();
});

test.describe('배송정보 입력', () => {
  test.beforeEach(async ({ inventoryPage, header, cartPage }) => {
    await inventoryPage.addToCart(backpack);
    await header.openCart();
    await cartPage.checkout();
  });

  const requiredFields = [
    { title: 'CHK-01 이름 누락', missing: 'firstName' },
    { title: 'CHK-02 성 누락', missing: 'lastName' },
    { title: 'CHK-03 우편번호 누락', missing: 'postalCode' },
  ] as const;

  for (const { title, missing } of requiredFields) {
    test(title, { tag: '@P1' }, async ({ page, checkoutInfo }) => {
      await checkoutInfo.submit({ ...buyer, [missing]: '' });

      await expect(checkoutInfo.errorMessage).toHaveText(checkoutError[missing]);
      await expect(page).toHaveURL('/checkout-step-one.html');
    });
  }

  test('CHK-09 입력 단계에서 취소', { tag: '@P2' }, async ({ page, checkoutInfo, cartPage }) => {
    await checkoutInfo.cancel();

    await expect(page).toHaveURL('/cart.html');
    await expect(cartPage.names).toHaveText([backpack.name]);
  });
});

test.describe('주문 요약', () => {
  test.beforeEach(async ({ inventoryPage, header, cartPage, checkoutInfo }) => {
    await inventoryPage.addToCart(backpack, bikeLight);
    await header.openCart();
    await cartPage.checkout();
    await checkoutInfo.submit(buyer);
  });

  test('CHK-06 상품 합계', { tag: '@P1' }, async ({ checkoutOverview }) => {
    await expect(checkoutOverview.names).toHaveText([backpack.name, bikeLight.name]);
    await expect(checkoutOverview.itemTotal).toHaveText(orderSummary.itemTotal);
  });

  test('CHK-07 세금과 총액', { tag: '@P1' }, async ({ checkoutOverview }) => {
    await expect(checkoutOverview.tax).toHaveText(orderSummary.tax);
    await expect(checkoutOverview.total).toHaveText(orderSummary.total);
  });

  // @NF-01: Firefox와 WebKit에서도 실행한다
  test(
    'CHK-08 주문 완료',
    { tag: ['@P1', '@NF-01'] },
    async ({ checkoutOverview, checkoutComplete, header, cartPage }) => {
      await checkoutOverview.finish();

      await expect(checkoutComplete.header).toHaveText(ORDER_COMPLETE);
      await expect(header.cartBadge).toHaveCount(0);

      await header.openCart();
      await expect(cartPage.items).toHaveCount(0);
    },
  );

  test(
    'CHK-10 요약 단계에서 취소',
    { tag: '@P2' },
    async ({ page, checkoutOverview, inventoryPage, header }) => {
      await checkoutOverview.cancel();

      await expect(page).toHaveURL('/inventory.html');
      await expect(header.cartBadge).toHaveText('2');
      await expect(inventoryPage.removeButton(backpack)).toBeVisible();
    },
  );
});

// 알려진 결함: 빈 장바구니로도 배송정보 화면에 들어간다. 기대 결과는 문서대로 둔다.
test(
  'CHK-11 빈 장바구니는 주문 차단',
  { tag: ['@P2', '@known-defect'] },
  async ({ page, header, cartPage, checkoutInfo }) => {
    await header.openCart();
    await expect(cartPage.items).toHaveCount(0);

    await cartPage.checkout();
    await waitForRender(page);

    await expect(page).not.toHaveURL('/checkout-step-one.html');
    await expect(checkoutInfo.firstName).toHaveCount(0);
  },
);
