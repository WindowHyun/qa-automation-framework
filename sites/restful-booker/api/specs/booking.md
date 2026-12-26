# 추정 명세: 예약 CRUD·계약

| 항목 | 내용 |
|---|---|
| 상태 | **승인** (2026-12-14, G1) |
| 작성일 | 2026-12-14 |
| 기대 결과 기준 | `docs/qa-framework-plans.html` API 탭 |
| 탐색 | `npm run explore:api:public` (AI), `npm run explore:api` (사용자) |

근거 표시: `문서` 기준 문서 / `관찰` 응답에서 확인 / `추정` 확인하지 못해 가정 / `미확인` 탐색에서 보내지 않음

## 흐름

![예약의 상태 변화와 막혀야 하는 요청](../../../../docs/diagrams/booking-lifecycle.svg)

## 관찰한 응답

| 요청 | 상태 | 본문 |
|---|---|---|
| `POST /booking` | 200 | `{"bookingid": 수, "booking": 예약}` |
| `GET /booking/:id` | 200 | 예약 (`bookingid` 없음) |
| `GET /booking?firstname=&lastname=` | 200 | `[{"bookingid": 수}]` |
| `PUT /booking/:id` (쿠키 토큰, Basic) | 200 | 바뀐 예약 |
| `PATCH /booking/:id` (쿠키 토큰) | 200 | 바뀐 예약 전체 |
| `DELETE /booking/:id` (쿠키 토큰) | 201 | 글자 `Created` |

`additionalneeds`를 보내지 않으면 응답에도 그 필드가 없다.

## 응답 스키마 (Zod)

모르는 필드가 있으면 실패하는 엄격한 객체로 정의한다.

| 이름 | 필드 | 근거 |
|---|---|---|
| 예약 | `firstname`, `lastname` 문자열 / `totalprice` 수 / `depositpaid` 참·거짓 / `bookingdates.checkin`·`checkout` `YYYY-MM-DD` 문자열 / `additionalneeds` 문자열(선택) | 관찰 |
| 생성 응답 | `bookingid` 정수, `booking` 예약 | 관찰 |
| 목록 응답 | `bookingid` 정수를 가진 객체의 배열 | 관찰 |

## 데이터

| 이름 | 값 |
|---|---|
| 기본 예약 | firstname 실행마다 고유, lastname `Tester`, totalprice 100, depositpaid true, 2027-01-10 ~ 2027-01-12, additionalneeds `Breakfast` |
| 변경 예약 | 모든 필드가 기본과 다름: 새 firstname, `Updated`, 200, false, 2027-02-01 ~ 2027-02-05, `Dinner` |
| 토큰 | 실행 중 `POST /auth`로 받아 `Cookie: token=...`으로 보낸다 |

부정 케이스는 기본 예약에서 **한 가지만** 틀리게 만든다. 거부되지 않고 만들어진 예약은 끝난 뒤 삭제를 시도한다.

## 케이스

### 생성

| ID | 우선 | 데이터 | 기대 결과 | 근거 |
|---|---|---|---|---|
| CRT-01 | P1 | 기본 예약 | 200, `bookingid` 있음, `booking`이 입력과 일치 | 문서, 관찰 |
| CRT-02 | P2 | `additionalneeds` 제외 | 200, 생성됨, 응답에 그 필드 없음 | 문서, 관찰 |
| CRT-03 | P1 | `firstname` 제외 | 4xx | 문서, 미확인 |
| CRT-04 | P1 | `lastname` 제외 | 4xx | 문서, 미확인 |
| CRT-05 | P1 | `bookingdates` 제외 | 4xx | 문서, 미확인 |
| CRT-06 | P2 | totalprice `"abc"` | 4xx | 문서, 기획 D1 |
| CRT-07 | P2 | totalprice -1 | 4xx | 문서, 기획 D1 |
| CRT-07 | P2 | totalprice 0, 1 | 200, 보낸 값 저장 | **추정** (기획 D2) |
| CRT-08 | P1 | checkin 2027-01-12, checkout 2027-01-10 | 4xx | 문서, 기획 D1 |
| CRT-10 | P2 | checkin 2027-02-30, checkout 2027-03-05 | 4xx | 문서, 기획 D1 |

CRT-10의 checkout은 2027-02-30이 3월 2일로 바뀌어도 순서가 맞는 날짜다. 거부 이유가 "없는 날짜"만 되게 한다.

### 조회

| ID | 우선 | 사전조건 | 요청 | 기대 결과 | 근거 |
|---|---|---|---|---|---|
| GET-01 | P1 | 예약 1건 | `GET /booking` | 200, 목록에 그 ID | 문서, 관찰 |
| GET-02 | P1 | 예약 1건 | `GET /booking/:id` | 200, 생성값과 전 필드 일치 | 문서, 관찰 |
| GET-03 | P1 | 없음 | ID 999999999 | 404 | 문서, 미확인 |
| GET-04 | P2 | 고유한 이름의 예약 | 이름 필터 | 목록이 그 ID 하나 | 문서, 관찰 |
| GET-06 | P2 | 없음 | `?checkin=abc` | 4xx | 문서, 미확인 |

### 수정

| ID | 우선 | 요청 | 기대 결과 | 근거 |
|---|---|---|---|---|
| PUT-01 | P1 | 변경 예약, 쿠키 토큰 | 200, 응답과 조회가 변경 예약과 일치 | 문서, 관찰 |
| PUT-02 | P2 | 변경 예약, Basic 인증 | 200, 조회에 반영 | 문서, 관찰 |
| PUT-03 | P1 | 인증 없음 | 403, 조회값 불변 | 문서, 미확인 |
| PUT-04 | P1 | `token=abc` | 403, 조회값 불변 | 문서 (불변 확인은 추가), 미확인 |
| PUT-05 | P2 | `lastname` 제외, 토큰 | 400, 조회값 불변 | 문서, 미확인 |
| PUT-06 | P2 | ID 999999999, 토큰 | 404 | 문서, 미확인 |
| PAT-01 | P1 | `firstname`만 | 200, 이름만 바뀌고 나머지 전 필드 유지 | 문서, 관찰 |
| PAT-02 | P2 | `bookingdates.checkout` 2027-01-15만 | 200, checkin 유지, checkout 변경 | 문서, **추정** (200) |
| PAT-04 | P2 | totalprice `"abc"` | 4xx, 조회값 불변 | 문서, 기획 D1 |
| PAT-05 | P1 | 인증 없음 | 403, 조회값 불변 | 문서, 미확인 |

PAT-02는 날짜 객체에 `checkout`만 담아 보낸다. 탐색에서는 이 형태를 보내지 않았다.

### 삭제·흐름·계약

| ID | 우선 | 절차 | 기대 결과 | 근거 |
|---|---|---|---|---|
| DEL-01 | P1 | 생성 → 삭제(토큰) | 201 | 문서, 관찰 |
| DEL-02 | P1 | 생성 → 삭제 → 조회 | 조회 404 | 문서, 미확인 |
| DEL-03 | P2 | 생성 → 삭제 → 삭제 | 두 번째 404 | 문서, 미확인 |
| DEL-04 | P1 | 생성 → 인증 없이 삭제 → 조회 | 삭제 403, 조회 200이고 값 유지 | 문서, 미확인 |
| FLOW-01 | P1 | 생성 → 조회 → 수정 → 조회 → 삭제 → 조회 | 200, 일치, 200, 변경값 일치, 201, 404 | 문서, 관찰 (마지막 404는 미확인) |
| CT-01 | P1 | 생성 응답, 조회 응답 | 엄격한 스키마 통과 | 문서, 관찰 |

## 문서와 다른 동작

정상 요청에서는 없다. 부정 케이스는 보내지 않았고 실행에서 확인한다.
