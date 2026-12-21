import { test as base } from '@playwright/test';
import { injectDefect } from '../mutation/inject';
import { CartPage } from '../pages/CartPage';
import { CheckoutCompletePage } from '../pages/CheckoutCompletePage';
import { CheckoutInfoPage } from '../pages/CheckoutInfoPage';
import { CheckoutOverviewPage } from '../pages/CheckoutOverviewPage';
import { Header } from '../pages/Header';
import { InventoryPage } from '../pages/InventoryPage';
import { ItemPage } from '../pages/ItemPage';
import { LoginPage } from '../pages/LoginPage';

interface Fixtures {
  loginPage: LoginPage;
  header: Header;
  inventoryPage: InventoryPage;
  itemPage: ItemPage;
  cartPage: CartPage;
  checkoutInfo: CheckoutInfoPage;
  checkoutOverview: CheckoutOverviewPage;
  checkoutComplete: CheckoutCompletePage;
  defectInjection: void;
}

export const test = base.extend<Fixtures>({
  // DEFECT 환경 변수가 있을 때만 동작한다 (npm run test:defects)
  defectInjection: [
    async ({ page }, use, testInfo) => {
      if (process.env.DEFECT) await injectDefect(page, process.env.DEFECT, testInfo);
      await use();
    },
    { auto: true },
  ],
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  header: async ({ page }, use) => {
    await use(new Header(page));
  },
  inventoryPage: async ({ page }, use) => {
    await use(new InventoryPage(page));
  },
  itemPage: async ({ page }, use) => {
    await use(new ItemPage(page));
  },
  cartPage: async ({ page }, use) => {
    await use(new CartPage(page));
  },
  checkoutInfo: async ({ page }, use) => {
    await use(new CheckoutInfoPage(page));
  },
  checkoutOverview: async ({ page }, use) => {
    await use(new CheckoutOverviewPage(page));
  },
  checkoutComplete: async ({ page }, use) => {
    await use(new CheckoutCompletePage(page));
  },
});

export { expect } from '@playwright/test';
