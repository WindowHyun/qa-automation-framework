# 추정 명세: 상품 목록·정렬·상세

| 항목 | 내용 |
|---|---|
| 상태 | **승인** (2026-12-14, G1) |
| 작성일 | 2026-12-14 |
| 기대 결과 기준 | `docs/qa-framework-plans.html` UI 탭 |
| 탐색 | `npm run explore:shop` (사용자 실행), `reports/explore-shop.txt` |

근거 표시: `문서` 기준 문서 / `관찰` 화면에서 확인 / `미확인` 탐색에서 실행하지 않음

## 흐름

![상품 목록, 정렬, 상세 이동](../../../../docs/diagrams/inventory-flow.svg)

## 선택자 (`data-test`, 모두 관찰)

`product-sort-container`, `inventory-item`, `inventory-item-name`, `inventory-item-desc`, `inventory-item-price`, `back-to-products`. 이미지는 `inventory-item` 안의 `img`.

## 상품 데이터 (관찰)

| 상품 | 가격 |
|---|---|
| Sauce Labs Backpack | $29.99 |
| Sauce Labs Bike Light | $9.99 |
| Sauce Labs Bolt T-Shirt | $15.99 |
| Sauce Labs Fleece Jacket | $49.99 |
| Sauce Labs Onesie | $7.99 |
| Test.allTheThings() T-Shirt (Red) | $15.99 |

## 케이스

| ID | 우선 | 사전조건 | 절차·데이터 | 기대 결과 | 근거 |
|---|---|---|---|---|---|
| SORT-01 | P2 | 상품 목록 | `za` 선택 후 `az` 선택 | 상품 6개, 이름 오름차순 | 문서, 관찰 |
| SORT-02 | P2 | 상품 목록 | `za` | 상품 6개, 이름 내림차순 | 문서, 관찰 |
| SORT-03 | P2 | 상품 목록 | `lohi` | 상품 6개, 가격 숫자 오름차순 | 문서, 관찰 |
| SORT-04 | P2 | 상품 목록 | `hilo` | 상품 6개, 가격 숫자 내림차순 | 문서, 관찰 |
| ITEM-01 | P2 | 상품 목록 | 6개 상품명을 각각 클릭 | 이름·설명·가격·이미지가 목록과 일치 | 문서, 관찰 (1개만) |
| ITEM-02 | P2 | problem_user 로그인 | 목록의 이미지 확인 | 이미지 6개가 서로 다름 | 문서 |

## 문서와 다른 동작

| ID | 문서의 기대 | 관찰 |
|---|---|---|
| **ITEM-02** | 상품별 이미지가 달라야 함 | 6개 모두 같은 이미지(`sl-404`). **결함 후보** |

ITEM-02는 `@known-defect`로 분리해 실행한다 (기획서 D1=B). 기대 결과는 바꾸지 않는다.
