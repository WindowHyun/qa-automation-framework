// 승인된 명세(ui/specs/inventory.md)의 상품 데이터
export interface Product {
  /** data-test 이름에 쓰이는 식별값 */
  slug: string;
  name: string;
  price: string;
}

export const products = {
  backpack: { slug: 'sauce-labs-backpack', name: 'Sauce Labs Backpack', price: '$29.99' },
  bikeLight: { slug: 'sauce-labs-bike-light', name: 'Sauce Labs Bike Light', price: '$9.99' },
  boltShirt: { slug: 'sauce-labs-bolt-t-shirt', name: 'Sauce Labs Bolt T-Shirt', price: '$15.99' },
  fleeceJacket: {
    slug: 'sauce-labs-fleece-jacket',
    name: 'Sauce Labs Fleece Jacket',
    price: '$49.99',
  },
  onesie: { slug: 'sauce-labs-onesie', name: 'Sauce Labs Onesie', price: '$7.99' },
  redShirt: {
    slug: 'test.allthethings()-t-shirt-(red)',
    name: 'Test.allTheThings() T-Shirt (Red)',
    price: '$15.99',
  },
} as const satisfies Record<string, Product>;

export const allProducts: Product[] = Object.values(products);
