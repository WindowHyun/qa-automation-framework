// 명세: ui/specs/checkout.md NF-02. ui-mobile 프로젝트(390x844)에서만 실행한다.
import type { Page } from '@playwright/test';
import { buyer } from '../data/buyer';
import { ORDER_COMPLETE, orderSummary } from '../data/messages';
import { products } from '../data/products';
import { STANDARD_STATE } from '../data/users';
import { expect, test } from '../fixtures/test';

const { backpack, bikeLight } = products;

async function expectNoHorizontalScroll(page: Page, screen: string) {
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width, `${screen} 화면의 폭`).toBeLessThanOrEqual(page.viewportSize()?.width ?? 0);
}

test.use({ storageState: STANDARD_STATE });

test(
  'NF-02 모바일에서 구매',
  { tag: '@P2' },
  async ({
    page,
    inventoryPage,
    header,
    cartPage,
    checkoutInfo,
    checkoutOverview,
    checkoutComplete,
  }) => {
    await inventoryPage.goto();
    await expect(inventoryPage.items).toHaveCount(6);
    await expectNoHorizontalScroll(page, '상품 목록');

    // 버튼이 다른 요소에 가려지면 클릭이 실패한다
    await inventoryPage.addToCart(backpack, bikeLight);
    await header.openCart();
    await expect(cartPage.items).toHaveCount(2);
    await expectNoHorizontalScroll(page, '장바구니');

    await cartPage.checkout();
    await expect(checkoutInfo.firstName).toBeVisible();
    await expectNoHorizontalScroll(page, '배송정보');

    await checkoutInfo.submit(buyer);
    await expect(checkoutOverview.total).toHaveText(orderSummary.total);
    await expectNoHorizontalScroll(page, '주문 요약');

    await checkoutOverview.finish();
    await expect(checkoutComplete.header).toHaveText(ORDER_COMPLETE);
    await expectNoHorizontalScroll(page, '완료');
  },
);
