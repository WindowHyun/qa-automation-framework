// 승인된 명세(ui/specs/login.md)의 기대 문구 E1~E5. 현재 동작에 맞춰 바꾸지 않는다.
export const loginError = {
  usernameRequired: 'Epic sadface: Username is required',
  passwordRequired: 'Epic sadface: Password is required',
  invalidCredentials: 'Epic sadface: Username and password do not match any user in this service',
  lockedOut: 'Epic sadface: Sorry, this user has been locked out.',
  accessDenied: "Epic sadface: You can only access '/inventory.html' when you are logged in.",
} as const;
