// 로그인 화면에 게시된 공개 데모 계정. 비밀 값이 아니다. 다른 값은 UI_PASSWORD 환경 변수로 바꾼다.
export const PASSWORD = process.env.UI_PASSWORD ?? 'secret_sauce';

export const users = {
  standard: 'standard_user',
  lockedOut: 'locked_out_user',
  problem: 'problem_user',
} as const;

/** ui-setup 프로젝트가 저장하는 standard_user 로그인 상태 (git 제외) */
export const STANDARD_STATE = 'playwright/.auth/saucedemo-standard.json';

/** 로그인하지 않은 상태 */
export const LOGGED_OUT = { cookies: [], origins: [] };
