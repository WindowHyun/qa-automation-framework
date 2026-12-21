# 추정 명세: 주문·호환

| 항목 | 내용 |
|---|---|
| 상태 | **승인** (2026-12-14, G1) |
| 작성일 | 2026-12-14 |
| 기대 결과 기준 | `docs/qa-framework-plans.html` UI 탭 |
| 탐색 | `npm run explore:shop` (사용자 실행) |

근거 표시: `문서` 기준 문서 / `관찰` 화면에서 확인 / `미확인` 탐색에서 실행하지 않음

## 흐름

![구매 흐름과 취소 경로, 점선은 결함](../../../../docs/diagrams/purchase-flow.svg)

## 선택자 (`data-test`, 모두 관찰)

`checkout`, `firstName`, `lastName`, `postalCode`, `continue`, `cancel`, `finish`, `error`, `subtotal-label`, `tax-label`, `total-label`, `complete-header`, `complete-text`

## 기대 문구 (모두 관찰)

| 키 | 전체 문장 | 문서의 문구 |
|---|---|---|
| C1 | `Error: First Name is required` | First Name is required |
| C2 | `Error: Last Name is required` | Last Name is required |
| C3 | `Error: Postal Code is required` | Postal Code is required |
| C4 | `Item total: $39.98` | Item total $39.98 |
| C5 | `Tax: $3.20` | Tax $3.20 |
| C6 | `Total: $43.18` | Total $43.18 |
| C7 | `Thank you for your order!` | 완료 메시지 |

C4~C6은 화면에 콜론이 있고 문서에는 없다. 금액은 일치하므로 표기 차이로 본다.

## 케이스

배송정보의 유효한 값은 `Tester` / `Kim` / `12345`. "2개 담김"은 Backpack($29.99)과 Bike Light($9.99).

| ID | 우선 | 사전조건 | 절차·데이터 | 기대 결과 | 근거 |
|---|---|---|---|---|---|
| CHK-01 | P1 | 1개 담김, 배송정보 화면 | 성·우편번호만 > Continue | C1, 화면 유지 | 문서, 관찰 |
| CHK-02 | P1 | 위와 같음 | 이름·우편번호만 | C2, 화면 유지 | 문서, 관찰 |
| CHK-03 | P1 | 위와 같음 | 이름·성만 | C3, 화면 유지 | 문서, 관찰 |
| CHK-06 | P1 | 2개 담김 | 요약 화면 확인 | 담긴 상품 2개, C4 | 문서, 관찰 |
| CHK-07 | P1 | 2개 담김 | 요약 화면 확인 | C5, C6 | 문서, 관찰 |
| CHK-08 | P1 | 요약 화면 | Finish | C7, 배지 없음, 장바구니 0개 | 문서, 관찰 |
| CHK-09 | P2 | 배송정보 화면 | Cancel | `/cart.html`, 항목 유지 | 문서, 관찰 |
| CHK-10 | P2 | 요약 화면 | Cancel | `/inventory.html`, 배지 유지 | 문서, 관찰 |
| CHK-11 | P2 | 빈 장바구니 | 장바구니 > Checkout | 배송정보 화면으로 넘어가지 않음 | 문서 |
| NF-01 | P2 | Firefox, WebKit | CHK-08 | 통과 | 문서, 미확인 |
| NF-02 | P2 | 390x844 | 담기 > 배송정보 > 요약 > 완료 | 완료, 화면마다 가로 스크롤 없음 | 문서, 미확인 |

## 문서와 다른 동작

| ID | 문서의 기대 | 관찰 |
|---|---|---|
| **CHK-11** | 빈 장바구니 주문 차단 | `/checkout-step-one.html`로 넘어가고 오류 없음. **결함 후보** |

CHK-11은 `@known-defect`로 분리해 실행한다 (기획서 D1=B). 기대 결과는 바꾸지 않는다.

빈 장바구니로 주문 **완료**까지 되는지는 확인하지 않았다.

NF-01, NF-02는 2026-12-14 테스트 실행에서 통과한 것을 확인했다.
