import type { Locator, Page } from '@playwright/test';
import type { Product } from '../data/products';

export type SortOption = 'az' | 'za' | 'lohi' | 'hilo';

export class InventoryPage {
  readonly items: Locator;
  readonly names: Locator;
  readonly prices: Locator;
  readonly images: Locator;
  private readonly sortSelect: Locator;
  private readonly menuButton: Locator;
  private readonly logoutButton: Locator;

  constructor(private readonly page: Page) {
    this.items = page.getByTestId('inventory-item');
    this.names = page.getByTestId('inventory-item-name');
    this.prices = page.getByTestId('inventory-item-price');
    this.images = this.items.locator('img'); // 이미지의 data-test는 상품마다 달라 태그로 찾는다
    this.sortSelect = page.getByTestId('product-sort-container');
    this.menuButton = page.getByRole('button', { name: 'Open Menu' });
    this.logoutButton = page.getByTestId('logout-sidebar-link');
  }

  async goto(): Promise<void> {
    await this.page.goto('/inventory.html');
  }

  card(product: Product): Locator {
    return this.items.filter({
      has: this.page.getByTestId('inventory-item-name').getByText(product.name, { exact: true }),
    });
  }

  removeButton(product: Product): Locator {
    return this.page.getByTestId(`remove-${product.slug}`);
  }

  async addToCart(...products: Product[]): Promise<void> {
    for (const product of products) {
      await this.page.getByTestId(`add-to-cart-${product.slug}`).click();
    }
  }

  async remove(product: Product): Promise<void> {
    await this.removeButton(product).click();
  }

  async sortBy(option: SortOption): Promise<void> {
    await this.sortSelect.selectOption(option);
  }

  async open(product: Product): Promise<void> {
    await this.names.getByText(product.name, { exact: true }).click();
  }

  async logout(): Promise<void> {
    await this.menuButton.click();
    await this.logoutButton.click();
  }
}
