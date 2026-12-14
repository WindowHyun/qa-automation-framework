// 결함 주입: 테스트와 기대값은 그대로 두고, 브라우저가 받는 스크립트를 바꿔 결함을 흉내 낸다.
import type { Page, TestInfo } from '@playwright/test';
import defects from './defects.json';

type DefectName = keyof typeof defects;

function isDefectName(name: string): name is DefectName {
  return Object.hasOwn(defects, name);
}

export async function injectDefect(page: Page, name: string, testInfo: TestInfo): Promise<void> {
  if (!isDefectName(name)) {
    throw new Error(`알 수 없는 DEFECT: ${name} (${Object.keys(defects).join(', ')})`);
  }

  await page.route('**/assets/index-*.js', async (route) => {
    const response = await route.fetch();
    let body = await response.text();

    for (const { pattern, replacement } of defects[name].replacements) {
      const regex = new RegExp(pattern, 'g');
      const matches = body.match(regex)?.length ?? 0;
      // 바뀐 것이 없는데 "주입했다"고 판단하지 않도록 정확히 1곳을 요구한다
      if (matches !== 1) {
        throw new Error(`결함 주입 실패(${name}): 대상 ${matches}곳, 1곳이어야 함 /${pattern}/`);
      }
      body = body.replace(regex, replacement);
    }

    testInfo.annotations.push({ type: 'defect-applied', description: name });
    await route.fulfill({ response, body });
  });
}
