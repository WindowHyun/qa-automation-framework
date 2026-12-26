// 승인된 명세(ui/specs/)의 기대 문구. 현재 동작에 맞춰 바꾸지 않는다.

// checkout.md C1~C3
export const checkoutError = {
  firstName: 'Error: First Name is required',
  lastName: 'Error: Last Name is required',
  postalCode: 'Error: Postal Code is required',
} as const;

// checkout.md C4~C7: Backpack + Bike Light 주문의 문서 값. 테스트에서 계산하지 않는다.
export const orderSummary = {
  itemTotal: 'Item total: $39.98',
  tax: 'Tax: $3.20',
  total: 'Total: $43.18',
} as const;

export const ORDER_COMPLETE = 'Thank you for your order!';

// login.md E1~E5
export const loginError = {
  usernameRequired: 'Epic sadface: Username is required',
  passwordRequired: 'Epic sadface: Password is required',
  invalidCredentials: 'Epic sadface: Username and password do not match any user in this service',
  lockedOut: 'Epic sadface: Sorry, this user has been locked out.',
  accessDenied: "Epic sadface: You can only access '/inventory.html' when you are logged in.",
} as const;
