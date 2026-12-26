# 추정 명세: 로그인·접근 제어

| 항목 | 내용 |
|---|---|
| 상태 | **승인** (2026-12-14, G1) |
| 작성일 | 2026-12-14 |
| 대상 | https://www.saucedemo.com |
| 기대 결과 기준 | `docs/qa-framework-plans.html` UI 탭 |

근거 표시: `문서` 기준 문서 / `관찰` 화면에서 확인 / `스크립트` 사이트의 JS 파일에서 확인, 화면 미확인

## 흐름

![로그인과 로그아웃 상태 전이 (숫자는 LOGIN-번호)](../../../../docs/diagrams/login-state.svg)

## 선택자

| 요소 | 선택자 | 근거 |
|---|---|---|
| 아이디 | `getByTestId('username')` | 관찰 |
| 비밀번호 | `getByTestId('password')` | 관찰 |
| Login 버튼 | `getByTestId('login-button')` | 관찰 |
| 오류 문구 | `getByTestId('error')` | 관찰 |
| 상품 항목 | `getByTestId('inventory-item')` | 관찰 |
| 메뉴 버튼 | `getByRole('button', { name: 'Open Menu' })` | 관찰 (클릭 성공) |
| Logout | `getByTestId('logout-sidebar-link')` | 관찰 (요소 존재), 클릭은 스크립트 |

## 기대 문구

| 키 | 전체 문장 | 문서의 문구 | 근거 |
|---|---|---|---|
| E1 | `Epic sadface: Username is required` | Username is required | 관찰 |
| E2 | `Epic sadface: Password is required` | Password is required | 관찰 |
| E3 | `Epic sadface: Username and password do not match any user in this service` | do not match | 관찰 |
| E4 | `Epic sadface: Sorry, this user has been locked out.` | locked out | 관찰 |
| E5 | `Epic sadface: You can only access '/inventory.html' when you are logged in.` | (접근 오류) | 관찰 |

## 케이스

"거부"는 URL이 `/`로 유지되고 오류 문구가 표시되는 것을 말한다. 오류 문구는 전체 일치로 검증한다.

| ID | 우선 | 사전조건 | 절차·데이터 | 기대 결과 | 근거 |
|---|---|---|---|---|---|
| LOGIN-01 | P1 | 로그인 화면 | standard_user로 로그인 | `/inventory.html`, 상품 6개 | 문서, 관찰 |
| LOGIN-02 | P1 | 로그인 화면 | 비밀번호만 입력 > Login | 거부, E1 | 문서, 관찰 |
| LOGIN-03 | P1 | 로그인 화면 | 아이디만 입력 > Login | 거부, E2 | 문서, 관찰 |
| LOGIN-04 | P2 | 로그인 화면 | 입력 없이 Login | 거부, E1 (아이디 오류가 먼저) | 문서, 관찰 |
| LOGIN-05 | P1 | 로그인 화면 | standard_user / 틀린 비밀번호 | 거부, E3 | 문서, 관찰 |
| LOGIN-06 | P1 | 로그인 화면 | nobody / 정상 비밀번호 | 거부, E3 (05와 동일) | 문서, 관찰 |
| LOGIN-07a | P2 | 로그인 화면 | `Standard_user` | 거부, E3 | 문서, 관찰 |
| LOGIN-07b | P2 | 로그인 화면 | `standard_user ` (뒤 공백) | 거부, E3 | 문서, 관찰 |
| LOGIN-08 | P1 | 로그인 화면 | locked_out_user | 거부, E4 | 문서, 관찰 |
| LOGIN-09 | P1 | 새 세션 | `/inventory.html` 직접 접속 | 로그인 화면(`/`), E5 | 문서, 관찰 |
| LOGIN-10 | P2 | standard_user 로그인 | 메뉴 > Logout > 뒤로가기 | 로그인 버튼 표시, 상품 항목 0개 | 문서 (**동작 미확인**) |

## 불일치

확인한 범위에서는 없음.

## 미확인

- 없음. LOGIN-10은 탐색에서 관찰하지 못했고(Logout을 링크로 잘못 가정), 2026-12-14 테스트 실행에서 기대 결과대로 통과한 것을 확인했다.

## 탐색 메모

- 비밀번호 없는 탐색: `npm run explore:public` (LOGIN-03, 04, 09)
- 비밀번호 제출 탐색: `npm run explore:login` (사람이 실행), 결과는 `reports/explore-login.txt`
- 로그인 화면 콘솔에 외부 오류 수집 서비스(backtrace)의 401 오류가 뜬다. 케이스의 기대 결과에는 포함하지 않는다.
- 결함 주입: 오류 문구가 스크립트 파일 하나(`/assets/index-*.js`)에 있어 문구 치환 방식이 가능하다. 잠긴 계정 차단 해제는 구현 때 확인한다.
