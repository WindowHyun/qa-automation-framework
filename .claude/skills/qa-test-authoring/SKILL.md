---
name: qa-test-authoring
description: 승인된 명세로 Playwright + TypeScript 테스트 코드(Page Object, Fixture, API 클라이언트, Zod 스키마)를 작성하거나 고칠 때 사용한다.
---

# 테스트 코드 작성

전제: 명세의 상태가 `승인`이어야 한다. 아니면 멈추고 승인을 요청한다.

## 구조

사이트마다 `sites/<사이트>/`에 둔다. 아래 경로는 그 안의 위치다.

| 위치 | 담는 것 |
|---|---|
| `ui/pages/` | Page Object: 선택자와 조작. 검증(`expect`)은 넣지 않는다 |
| `ui/fixtures/` | Page Object 주입, 공통 사전조건 |
| `ui/data/` | 테스트 데이터, 기대 문구 상수 |
| `ui/tests/` | 테스트와 검증 |
| `api/clients/`, `api/schemas/`, `api/factories/`, `api/tests/` | API 호출, Zod 스키마, 데이터 생성, 테스트 |

## 규칙

- 선택자: `getByTestId`(`data-test`) → `getByRole`. 둘 다 안 되면 다른 방법을 쓰고 이유를 주석으로 남긴다.
- 테스트 이름은 `LOGIN-01 정상 로그인` 형식. 태그는 `{ tag: '@P1' }` 또는 `'@P2'`.
- 테스트는 각자 사전조건을 만들고 실행 순서에 의존하지 않는다.
- 자동 대기 검증(`await expect(locator)...`)을 쓴다. `waitForTimeout`은 쓰지 않는다.
- 기대값은 명세에서 가져온다. 현재 동작에 맞춰 바꾸지 않는다.
- `skip`, `fixme`, `only`, 검증 삭제나 완화로 통과시키지 않는다.

## 끝내기 전

```
npm run check
npm run test:list
```

테스트 실행은 AI나 API 키 없이 돌아가야 한다. 공개 사이트에 로그인하는 실행은 사람이 한다.
