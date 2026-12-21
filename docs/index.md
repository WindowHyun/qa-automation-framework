# QA 자동화 프레임워크 문서

AI가 만들고, 코드가 실행하고, 사람이 승인하는 QA 자동화 포트폴리오 프로젝트의 기획서와 명세서입니다.
저장소: [GitHub](https://github.com/WindowHyun/qa-automation-framework)

## 작업 흐름

![AI 작업 흐름과 사람 승인 지점](diagrams/workflow.svg)

## 진행 상황

| 단계 | 내용 | 기획서 | 명세서 | 상태 |
|---|---|---|---|---|
| 1 | 프레임워크 뼈대, 로그인 | [1단계 기획](plans/step1-login-test-plan.md) | [로그인](../sites/saucedemo/ui/specs/login.md) | 완료 |
| 2 | 상품·장바구니·주문·호환 | [2단계 기획](plans/step2-shop-test-plan.md) | [상품](../sites/saucedemo/ui/specs/inventory.md), [장바구니](../sites/saucedemo/ui/specs/cart.md), [주문](../sites/saucedemo/ui/specs/checkout.md) | 완료 |
| 3 | API (Restful-Booker) | [3단계 기획](plans/step3-api-test-plan.md) | [인증](../sites/restful-booker/api/specs/auth.md), [예약](../sites/restful-booker/api/specs/booking.md) | 완료 |
| 4 | GitHub Actions, 문서 | [4단계 기획](plans/step4-ci-readme-plan.md) | - | 완료 |
| 5 | 다른 사이트에 적용 | [5단계 기획](plans/step5-portability-plan.md) | - | 5-1 완료, 5-2 승인 대기 |

> 5단계에서 폴더 구조가 바뀌어 `ui/`는 `sites/saucedemo/ui/`, `api/`는 `sites/restful-booker/api/`로 옮겼습니다. 1~4단계 기획서의 경로는 당시 기준 그대로 둡니다.

## UI 결과 (2026-12-14, Windows 로컬 실행)

| 항목 | 결과 |
|---|---|
| 자동화 | P1·P2 33건 (P1 16건, P2 17건) |
| 전체 실행 | 35건 통과 (환경 점검·로그인 준비 포함) |
| 알려진 결함 | 2건 (CHK-11, ITEM-02) |
| 결함 주입 | 판정 10건 모두 검출 |

## 그 밖의 문서

- [새 사이트 도입 절차](onboarding/new-site.md): 체크리스트와 `npm run site:new`
- 기획서·명세서 템플릿: [기획서](plans/_template.md), [명세서](specs/_template.md)
- [결함 기록](defects.md)
- [AI 검토 기록](ai-review-log.md)
- [기준 기획서 (UI, API, FE/BE)](qa-framework-plans.html)
