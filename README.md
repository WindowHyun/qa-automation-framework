# QA 자동화 프레임워크

[![CI](https://github.com/WindowHyun/qa-automation-framework/actions/workflows/ci.yml/badge.svg)](https://github.com/WindowHyun/qa-automation-framework/actions/workflows/ci.yml)
[![Nightly](https://github.com/WindowHyun/qa-automation-framework/actions/workflows/nightly.yml/badge.svg)](https://github.com/WindowHyun/qa-automation-framework/actions/workflows/nightly.yml)

**AI가 만들고, 코드가 실행하고, 사람이 승인하는** QA 자동화 포트폴리오 프로젝트입니다.
Playwright + TypeScript로 공개 데모 사이트 두 곳을 검증합니다: 쇼핑몰 UI [SauceDemo](https://www.saucedemo.com)와 예약 API [Restful-Booker](https://restful-booker.herokuapp.com). (두 사이트의 운영자와는 관계없는 개인 프로젝트입니다.)

**📄 [기획서·명세서 보기](https://windowhyun.github.io/qa-automation-framework/)** (작업 흐름과 화면 흐름 그림 포함)

## 한눈에 보기

| 항목 | UI (SauceDemo) | API (Restful-Booker) |
|---|---|---|
| 자동화한 테스트 | 33개 (P1 16, P2 17) | 39개 (P1 22, P2 17). 기준 문서의 35건 중 변형이 있는 케이스를 나눈 수 |
| 일반 실행 | **35개 통과** (4개 브라우저, 환경 점검 포함) | **28개 통과** (환경 점검 포함) |
| 알려진 결함 | 테스트 2개, 결함 2개 | 테스트 12개, 결함 8개 |
| 결함 주입 확인 | 10건 모두 검출 (12-21 규칙 수정 후 재확인, Linux 포함) | 8건 모두 검출 |
| 검증한 날 | 2026-12-14 | 2026-12-21 |

- 실제 사이트에서 **결함 10개**를 찾아 재현 절차와 함께 [기록](docs/defects.md)했습니다.
- 알려진 결함은 기대 결과를 바꾸지 않고 `@known-defect`로 분리해, 실패가 그대로 드러나게 합니다.
- 테스트가 정말 결함을 잡는지, 응답을 일부러 틀리게 만들어 확인합니다 (결함 주입).
- 위 결과는 Windows 로컬 실행입니다. 반복 실행은 UI 3회, API 3회까지 확인했습니다.
- Linux(GitHub Actions)에서는 2026-12-21에 수동 실행한 CI, Nightly, Mutation이 모두 통과했습니다 ([기록](docs/plans/step4-ci-readme-plan.md)). UI 결함 주입은 처음에 대상 사이트가 스크립트를 다시 배포해 규칙 3개가 어긋났고, 규칙을 고친 뒤 10건 모두 검출됩니다.

## 작업 흐름

![탐색에서 승인, 생성, 실행, 분석까지의 작업 흐름](docs/diagrams/workflow.svg)

- 테스트 실행에는 **AI도 API 키도 필요 없습니다.**
- 단계마다 [테스트 기획서](docs/plans)를 먼저 쓰고 승인받은 뒤 코드를 작성합니다.
- 작업 규칙은 [`.claude/skills/`](.claude/skills)에 테스트 설계, 코드 작성, 실패 분석 스킬로 정리했습니다.
- AI는 공개 사이트에 비밀번호를 입력하지 않습니다. 로그인이 필요한 탐색과 실행은 사람이 합니다.
- AI 결과를 받아들였는지, 돌려보냈는지는 [검토 기록](docs/ai-review-log.md)에 남깁니다.

반려한 사례

| AI 결과물 | 문제 | 조치 |
|---|---|---|
| 첫 1단계 계획 | 작업 순서만 있고 테스트 기획이 아니었다 | 테스트 기획서를 새로 작성 |
| 탐색 스크립트 | Logout을 확인 없이 링크로 가정했다 (실제는 버튼) | `data-test` 선택자로 수정 |
| ITEM-01, CART-06 | 화면이 바뀌기 전에 검사해 실패했다 | 대기 조건 추가, 기대값은 유지 |
| 결과 폴더 설정 | 결함 실행의 증거가 다음 실행 때 지워졌다 | 설정 수정 후 위치 확인 |

## 빠른 시작

Node.js 20.19 이상(20.x), 22.13 이상(22.x) 또는 24 이상이 필요합니다 (확인한 버전: 26, `.nvmrc`).

```bash
git clone https://github.com/WindowHyun/qa-automation-framework.git
cd qa-automation-framework
npm ci
npx playwright install chromium firefox webkit   # UI 테스트용 브라우저. API만 돌리면 필요 없습니다
npm run test:ui
npm run test:api
```

Windows PowerShell에서 스크립트 실행이 막히면 `npm` 대신 `npm.cmd`, `npx` 대신 `npx.cmd`를 씁니다.
공개 사이트이므로 반복 실행은 자제해 주세요. 코드의 계정과 비밀번호는 SauceDemo 로그인 화면과 Restful-Booker에 공개된 데모 값입니다.

| 명령 | 설명 |
|---|---|
| `npm run test:ui` | 전체 UI 테스트 (Chromium, Firefox, WebKit, 모바일) |
| `npm run test:ui:smoke` | UI P1만 Chromium으로 (PR용) |
| `npm run test:api` | API 테스트 |
| `npm run test:known-defects` | UI 알려진 결함 2개. **실패해야 정상**입니다 |
| `npm run test:api:known-defects` | API 알려진 결함 12개. **실패해야 정상**입니다 |
| `npm run verify:known-defects` | 위 두 실행이 모두 실패했는지 확인 |
| `npm run test:defects`, `npm run test:api:defects` | 결함을 주입하고 테스트가 잡는지 확인 |
| `npm run check:defect-rules` | UI 결함 주입 규칙이 지금 사이트에 맞는지 확인 (로그인 없음) |
| `npm run test:env`, `npm run test:api:env` | 대상 사이트가 응답하는지 확인 |
| `npm run report` | HTML 리포트 열기 |
| `npm run check` | 타입 검사와 린트 |
| `npm run check:secrets` | API 결과에 토큰·비밀번호가 남았는지 검사 |
| `--site=<이름>` | 위 명령 대부분에 붙여 사이트를 고른다. 예: `npm run test:api -- --site=<이름>` |
| `npm run docs:build`, `npm run docs:check` | 기획서·명세서의 HTML과 그림 생성, 최신인지 확인 ([`docs/index.html`](docs/index.html), 원본은 `.md`) |

사이트마다 `sites/<이름>/site.json`에 주소와 설정이 있습니다. 위 명령은 인자 없이 기본 사이트(`sites/defaults.json`: UI는 saucedemo, API는 restful-booker)를 쓰고, 다른 사이트는 `npm run test:ui -- --site=<이름>`처럼 고릅니다.
`BASE_URL`로는 **같은 앱을 띄운 다른 주소**(스테이징 등)로 바꿀 수 있고, API는 `API_BASE_URL`, `API_USERNAME`, `API_PASSWORD`로 바꿀 수 있습니다. UI 비밀번호는 `UI_PASSWORD`입니다. 매번 설정하기 번거로우면 `.env.example`을 `.env`로 복사해 적습니다 (`.env`는 git에서 제외).
다른 사이트에는 주소만 바꿔서 적용할 수 없습니다. 작업 절차와 도구는 재사용하고 화면 코드와 테스트는 새로 써야 합니다 ([적용 범위, 2단계 기획서 13절](https://windowhyun.github.io/qa-automation-framework/plans/step2-shop-test-plan.html)).

## CI (GitHub Actions)

| 워크플로 | 언제 | 무엇을 |
|---|---|---|
| [`ci.yml`](.github/workflows/ci.yml) | PR, 수동 | 타입·린트·문서 최신 확인 → UI P1 스모크(Chromium), API 전체 |
| [`nightly.yml`](.github/workflows/nightly.yml) | 매일 한국 시간 03시, 수동 | UI 전체(4개 브라우저), API 전체, 알려진 결함(14개)이 **여전히 실패하는지** 확인, UI 결함 주입 규칙이 사이트에 맞는지 확인 |
| [`mutation.yml`](.github/workflows/mutation.yml) | 수동 | 결함 주입 확인 (요청이 많아 자동으로 돌리지 않음) |

- HTML 리포트는 보관물(14일)로 남고, 실패하면 trace와 스크린샷이 함께 올라옵니다.
- API 결과는 올리기 전에 토큰·비밀번호가 남았는지 검사하고, 걸리면 올리지 않습니다.
- 저장소 비밀 값을 쓰지 않고 권한은 읽기뿐입니다. 공개 사이트 부하를 줄이려고 재시도는 없고 새 푸시가 오면 이전 실행은 취소합니다.
- 알려진 결함 확인은 **전부 실패해야 통과**합니다. 서버가 고쳐져 하나라도 통과하면 CI가 빨개져 알려 줍니다.

## 발견한 결함

재현 절차는 [`docs/defects.md`](docs/defects.md)에 있습니다. 심각도는 AI 제안이며 사람이 확정합니다.

| ID | 대상 | 내용 | 심각도 |
|---|---|---|---|
| DEF-001 | UI | 빈 장바구니로도 배송정보 화면에 들어간다 | 중간 |
| DEF-002 | UI | `problem_user`에게는 상품 이미지 6개가 모두 같다 | 중간 |
| DEF-003 | API | 날짜 하나만 부분 수정하면 다른 날짜가 `0NaN-aN-aN`으로 저장된다 | 높음 |
| DEF-004 | API | 금액에 문자열을 보내도 거부되지 않고 `null`이 된다 | 높음 |
| DEF-005 | API | 없는 날짜(2027-02-30)가 거부되지 않고 다른 날짜로 바뀐다 | 중간 |
| DEF-006 | API | 체크아웃이 체크인보다 빨라도 생성된다 | 중간 |
| DEF-007 | API | 음수 금액이 그대로 생성된다 | 중간 |
| DEF-008 | API | 필수값이 없으면 4xx가 아니라 500이 온다 | 중간 |
| DEF-009 | API | 날짜 필터가 날짜가 아니면 500이 온다 | 낮음 |
| DEF-010 | API | 없는 예약의 삭제·수정이 404가 아니라 405다 | 낮음 |

## 구조

```text
sites/                     사이트마다 폴더 하나. 새 사이트는 여기에만 더한다
  defaults.json            인자 없이 쓰는 기본 사이트 (UI, API 각각)
  saucedemo/               SauceDemo UI
    site.json              주소, 선택자 속성, 계정 환경 변수, 브라우저 구성
    ui/
      specs/               추정 명세 (승인 대상)
      tests/               테스트
      pages/               Page Object
      fixtures/            Fixture
      data/                테스트 데이터, 기대 문구
      setup/               로그인 상태 준비
      env/                 환경 점검
      explore/             playwright-cli 탐색 시나리오
      mutation/            결함 주입 규칙과 주입 방식
  restful-booker/          Restful-Booker API
    site.json
    api/
      specs/ tests/        명세와 테스트
      clients/ schemas/    API 호출 래퍼, Zod 응답 스키마
      factories/ fixtures/ 테스트 데이터 생성, Fixture
      data/                공개 데모 계정
      env/ explore/        환경 점검, 응답 형식 수집
      mutation/            결함 주입 프록시와 규칙
playwright.config.ts       sites/*/site.json을 읽어 프로젝트를 만든다 (<사이트>/<이름>)
scripts/                   실행 래퍼, 알려진 결함·비밀 값·문서 확인, 결함 주입 실행기
.github/       워크플로와 공통 준비 단계
docs/          기획서, 명세서, 결함 기록, AI 검토 기록
```

## 설계 결정

| 결정 | 이유 |
|---|---|
| 선택자는 `data-test` 우선, 그다음 role | 화면 모양이 바뀌어도 덜 깨진다 |
| Page Object에는 검증을 넣지 않음 | 테스트만 읽어도 기대 결과가 보인다 |
| 재시도 0, 동시 실행 2 | 간헐 실패를 숨기지 않고 공개 사이트 부하를 줄인다 |
| 고정 대기와 `skip`을 ESLint로 차단 | 규칙을 코드로 지킨다 |
| 알려진 결함은 `@known-defect`로 분리 | 기대 결과를 바꾸지 않고 실패를 드러낸다 |
| API는 trace를 끄고 가린 요청·응답 기록을 첨부 | trace에는 토큰과 비밀번호가 원문으로 남는다 |
| "거부"는 4xx만 인정 | 서버 오류(5xx)로 막힌 것을 통과로 보지 않는다 |

## 한계와 다음 단계

- **테스트 코드는 사람이 리뷰하지 않았습니다.** 사람의 승인은 기획서와 명세까지 마쳤습니다.
- 공개 데모 사이트에 의존하므로 사이트가 바뀌거나 초기화되면 결과가 달라질 수 있습니다.
- 결함 주입은 UI 10건, API 8건만 확인했습니다. 나머지 케이스가 결함을 잡는지는 확인하지 않았습니다.
- 안정성은 3회 연속 실행까지 확인했습니다 (10회는 하지 않음).
- 결함 주입 규칙은 대상 사이트의 스크립트 모양에 맞춘 것이라 사이트가 다시 배포되면 어긋납니다. 2026-12-21에 UI 규칙 3개가 어긋나 고쳤고(Windows와 Linux에서 10건 재검출 확인), 매일 실행에서 규칙이 맞는지 먼저 확인합니다 ([기록](docs/plans/step4-ci-readme-plan.md)).
- 다음 단계 후보: 테스트 코드 리뷰 반영, 결함 주입 범위 확대, 새 알려진 결함이 생길 때의 분류 절차 정리.

## 문서

| | |
|---|---|
| 기획서 | [1단계](docs/plans/step1-login-test-plan.md), [2단계](docs/plans/step2-shop-test-plan.md), [3단계](docs/plans/step3-api-test-plan.md), [4단계](docs/plans/step4-ci-readme-plan.md) |
| 명세서 | [로그인](sites/saucedemo/ui/specs/login.md), [상품](sites/saucedemo/ui/specs/inventory.md), [장바구니](sites/saucedemo/ui/specs/cart.md), [주문](sites/saucedemo/ui/specs/checkout.md), [인증](sites/restful-booker/api/specs/auth.md), [예약](sites/restful-booker/api/specs/booking.md) |
| 기록 | [결함 기록](docs/defects.md), [AI 검토 기록](docs/ai-review-log.md) |
| 새 사이트 | [도입 절차](docs/onboarding/new-site.md), `npm run site:new -- <이름> --ui-url=<주소>` |

## 라이선스

[MIT](LICENSE). 이 라이선스는 이 저장소의 코드와 문서에만 적용됩니다. 테스트 대상인 SauceDemo와 Restful-Booker에는 각 운영자의 조건이 적용됩니다.
