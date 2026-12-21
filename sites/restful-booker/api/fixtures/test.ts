import { test as base, expect } from '@playwright/test';
import { BookerClient, type ApiResult, type Auth } from '../clients/booker-client';
import { account } from '../data/account';
import { newBooking } from '../factories/booking';
import type { Booking } from '../schemas/booking';

interface Bookings {
  /** 사전조건: 예약을 만든다. 끝나면 삭제를 시도한다. */
  create(data?: Booking): Promise<{ id: number; booking: Booking }>;
  /** 거부돼야 할 요청이 예약을 만들었으면 삭제 대상으로 기억한다. */
  track(result: ApiResult): void;
}

interface TestFixtures {
  apiLog: string[];
  api: BookerClient;
  token: Auth;
  bookings: Bookings;
}

interface WorkerFixtures {
  /** 처음 부를 때 한 번만 토큰을 발급받아 작업자 안에서 다시 쓴다. */
  getToken: () => Promise<string>;
}

export const test = base.extend<TestFixtures, WorkerFixtures>({
  getToken: [
    async ({ playwright }, use, workerInfo) => {
      const { baseURL, extraHTTPHeaders } = workerInfo.project.use;
      const context = await playwright.request.newContext({ baseURL, extraHTTPHeaders });
      let token: string | undefined;

      await use(async () => {
        if (token) return token;
        const { status, body } = await new BookerClient(context).createToken(account);
        const issued = (body as { token?: unknown }).token;
        if (typeof issued !== 'string' || !issued) {
          throw new Error(`사전조건 실패: 토큰이 발급되지 않았습니다 (상태 ${status})`);
        }
        token = issued;
        return token;
      });

      await context.dispose();
    },
    { scope: 'worker' },
  ],

  // 가린 요청·응답 기록을 리포트에 첨부한다 (기획 D3)
  apiLog: async ({}, use, testInfo) => {
    const log: string[] = [];
    await use(log);
    await testInfo.attach('api-log.txt', { body: log.join('\n'), contentType: 'text/plain' });
  },

  api: async ({ request, apiLog }, use) => {
    await use(new BookerClient(request, apiLog));
  },

  token: async ({ getToken }, use) => {
    await use({ token: await getToken() });
  },

  bookings: async ({ api, apiLog, getToken }, use) => {
    const created: number[] = [];
    const track = (result: ApiResult) => {
      const id = (result.body as { bookingid?: unknown } | null)?.bookingid;
      if (typeof id === 'number') created.push(id);
    };

    await use({
      track,
      async create(data = newBooking()) {
        const result = await api.create(data);
        track(result);
        expect(result.status, '사전조건: 예약 생성').toBe(200);
        const id = (result.body as { bookingid: number }).bookingid;
        expect(typeof id, '사전조건: bookingid').toBe('number');
        return { id, booking: data };
      },
    });

    // 정리: 공개 서버에 데이터를 덜 남긴다. 실패해도 테스트 결과에 넣지 않는다
    if (created.length === 0) return;
    apiLog.push('--- 정리 (테스트 결과와 무관) ---');
    try {
      const token = await getToken();
      for (const id of created) await api.delete(id, { token });
    } catch (error) {
      console.warn(`예약 정리 실패: ${error instanceof Error ? error.message : error}`);
    }
  },
});

export { expect };
