import type { Locator, Page } from '@playwright/test';
import type { Product } from '../data/products';

export class CartPage {
  readonly items: Locator;
  readonly names: Locator;
  readonly quantities: Locator;
  private readonly checkoutButton: Locator;

  constructor(private readonly page: Page) {
    this.items = page.getByTestId('inventory-item');
    this.names = page.getByTestId('inventory-item-name');
    this.quantities = page.getByTestId('item-quantity');
    this.checkoutButton = page.getByTestId('checkout');
  }

  async remove(product: Product): Promise<void> {
    await this.page.getByTestId(`remove-${product.slug}`).click();
  }

  async checkout(): Promise<void> {
    await this.checkoutButton.click();
  }
}
