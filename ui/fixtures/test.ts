import { test as base } from '@playwright/test';
import { injectDefect } from '../mutation/inject';
import { InventoryPage } from '../pages/InventoryPage';
import { LoginPage } from '../pages/LoginPage';

interface Fixtures {
  loginPage: LoginPage;
  inventoryPage: InventoryPage;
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
  inventoryPage: async ({ page }, use) => {
    await use(new InventoryPage(page));
  },
});

export { expect } from '@playwright/test';
