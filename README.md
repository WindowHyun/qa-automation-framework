# QA 자동화 프레임워크

**AI가 만들고, 코드가 실행하고, 사람이 승인하는** QA 자동화 포트폴리오 프로젝트입니다.
Playwright + TypeScript로 공개 데모 쇼핑몰 [SauceDemo](https://www.saucedemo.com)의 UI를 검증합니다. (SauceDemo를 만든 Sauce Labs와는 관계없는 개인 프로젝트입니다.)

**📄 [기획서·명세서 보기](https://windowhyun.github.io/qa-automation-framework/)** (작업 흐름과 화면 흐름 그림 포함)

## 진행 상황

| 단계 | 내용 | 상태 |
|---|---|---|
| 1 | 프레임워크 뼈대, 로그인 | 완료 |
| 2 | 상품·장바구니·주문·호환 | 완료 |
| 3 | API ([Restful-Booker](https://restful-booker.herokuapp.com)) | 완료 |
| 4 | GitHub Actions, 문서 | 진행 중 |

## UI 결과 (2026-12-14, Windows 로컬 실행)

| 항목 | 결과 |
|---|---|
| 자동화 | P1·P2 33건 (P1 16건, P2 17건) |
| `test:ui` | 35건 통과 (환경 점검·로그인 준비 포함, Chromium·Firefox·WebKit·모바일) |
| P1 | 16건 모두 통과 |
| P2 | 15건 통과, 2건은 알려진 결함 |
| 결함 주입 | 판정 10건 모두 검출 |

발견한 결함 ([재현 절차](docs/defects.md))

- **DEF-001:** 빈 장바구니로도 배송정보 화면에 들어간다.
- **DEF-002:** `problem_user`에게는 상품 이미지 6개가 모두 같다.

API 결과 (2026-12-21, 실제 서버): `test:api` 28개 통과, 알려진 결함 12개 실패(결함 8개), 3회 연속 실행도 같은 결과, 결함 주입 8건 모두 검출입니다. 가장 심각한 것은 날짜 하나만 부분 수정하면 다른 날짜가 `0NaN-aN-aN`으로 저장되는 DEF-003입니다.

## AI 활용 방식

```text
탐색 → 추정 명세(ui/specs) → 사람 승인 → 테스트 생성 → 실행 → 실패 분석
```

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

사람의 승인은 기획서와 명세까지 마쳤고, 테스트 코드 리뷰는 진행 중입니다.

## 실행 방법

Node.js 20.19 이상이 필요합니다 (확인한 버전: 26).

```bash
npm ci
npx playwright install chromium firefox webkit
npm run test:ui
```

Windows PowerShell에서 스크립트 실행이 막히면 `npm` 대신 `npm.cmd`, `npx` 대신 `npx.cmd`를 씁니다.

| 명령 | 설명 |
|---|---|
| `npm run test:ui` | 전체 UI 테스트 |
| `npm run test:known-defects` | 알려진 결함 2건. **실패해야 정상**입니다 |
| `npm run test:defects` | 결함을 주입하고 테스트가 잡는지 확인 |
| `npm run test:env` | 대상 사이트가 열리는지 확인 |
| `npm run test:api` | API 테스트 (Restful-Booker) |
| `npm run test:api:known-defects` | API의 알려진 결함 테스트 12개 (결함 8개). **실패해야 정상**입니다 |
| `npm run test:api:defects` | 중계 프록시로 응답을 틀리게 만들고 API 테스트가 잡는지 확인 |
| `npm run test:api:env` | API 서버가 응답하는지 확인 |
| `npm run report` | HTML 리포트 열기 |
| `npm run check` | 타입 검사와 린트 |
| `npm run docs:build` | 기획서·명세서의 HTML과 그림 생성 ([`docs/index.html`](docs/index.html), 원본은 `.md`) |

`BASE_URL` 환경 변수로는 **같은 앱을 띄운 다른 주소**(스테이징 등)로 바꿀 수 있습니다. 기본 주소는 `ui/target.json`에 있고, 테스트와 탐색이 함께 씁니다.
다른 사이트에는 주소만 바꿔서 적용할 수 없습니다. 작업 절차와 도구는 재사용하고 화면 코드와 테스트는 새로 써야 합니다 ([적용 범위, 2단계 기획서 13절](https://windowhyun.github.io/qa-automation-framework/plans/step2-shop-test-plan.html)).
공개 사이트이므로 반복 실행은 자제해 주세요.
코드의 계정과 비밀번호는 SauceDemo 로그인 화면과 Restful-Booker에 공개된 데모 값입니다.
API의 대상 주소는 `api/target.json`에 있고 `API_BASE_URL`, `API_USERNAME`, `API_PASSWORD`로 바꿀 수 있습니다.

## 구조

```text
ui/
  specs/      추정 명세 (승인 대상)
  tests/      테스트
  pages/      Page Object
  fixtures/   Fixture
  data/       테스트 데이터, 기대 문구
  setup/      로그인 상태 준비
  env/        환경 점검
  explore/    playwright-cli 탐색 시나리오
  mutation/   결함 주입
  target.json 대상 주소
api/
  specs/      추정 명세 (승인 대상)
  tests/      테스트
  clients/    API 호출 래퍼
  schemas/    Zod 응답 스키마
  factories/  테스트 데이터 생성
  fixtures/   Fixture
  data/       공개 데모 계정
  env/        환경 점검
  explore/    응답 형식 수집
  mutation/   결함 주입 프록시
  target.json 대상 주소
docs/         기획서, 결함 기록, AI 검토 기록
```

## 설계 결정

| 결정 | 이유 |
|---|---|
| 선택자는 `data-test` 우선, 그다음 role | 화면 모양이 바뀌어도 덜 깨진다 |
| Page Object에는 검증을 넣지 않음 | 테스트만 읽어도 기대 결과가 보인다 |
| 재시도 0, 동시 실행 2 | 간헐 실패를 숨기지 않고 공개 사이트 부하를 줄인다 |
| 고정 대기와 `skip`을 ESLint로 차단 | 규칙을 코드로 지킨다 |
| 알려진 결함은 `@known-defect`로 분리 | 기대 결과를 바꾸지 않고 실패를 드러낸다 |

## 한계

- 결함 주입은 일부 케이스만 확인했습니다.
- 10회 연속 실행으로 안정성을 확인하지 않았습니다 (3회만).
- Linux와 CI에서는 아직 실행하지 않았습니다.
