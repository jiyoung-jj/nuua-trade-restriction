import { test, expect, Page } from '@playwright/test';

const pages = [
  { path: '/', title: '기획 문서' },
  { path: '/trade-restriction/', title: '거래제한 시간 (23:50~00:10) 대응안', svgs: 1 },
];

async function open(page: Page, path: string) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  // 외부 글꼴은 테스트에서 막음: 오프라인·사내망에서도 결과가 같도록
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.goto(path);
  // 표 렌더러가 있는 문서는 렌더링 완료까지 대기
  if (await page.locator('script[src*="table-render"]').count()) {
    await expect(page.locator('html')).toHaveAttribute('data-rendered', 'ok');
  }
  return errors;
}

for (const p of pages) {
  test.describe(p.path, () => {
    test('스크립트 오류 없이 열림', async ({ page }) => {
      const errors = await open(page, p.path);
      await expect(page).toHaveTitle(p.title);
      expect(errors).toEqual([]);
    });

    test('가로 스크롤 없음', async ({ page }) => {
      await open(page, p.path);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(1);
    });

    test('검색 노출 차단 메타 있음', async ({ page }) => {
      await open(page, p.path);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    });

    if (p.svgs) {
      test('흐름도 렌더링', async ({ page }) => {
        await open(page, p.path);
        await expect(page.locator('figure svg')).toHaveCount(p.svgs);
        for (const id of ['fa']) {
          const box = await page.locator(`#${id} svg`).boundingBox();
          expect(box?.height ?? 0).toBeGreaterThan(100);
        }
      });

      test('같은 종류의 열은 모든 표에서 같은 위치·폭', async ({ page }, info) => {
        test.skip(info.project.name === 'mobile', '모바일은 표를 세로로 쌓음');
        await open(page, p.path);
        const cols = await page.$$eval('table[data-table]', (ts) =>
          ts.flatMap((t) =>
            [...t.querySelectorAll('thead th')].map((th, i, all) => {
              const r = th.getBoundingClientRect();
              const type = th.className.replace('c-', '');
              return { table: (t as HTMLElement).dataset.table, type, first: i === 0, last: i === all.length - 1, left: Math.round(r.left), right: Math.round(r.right), width: Math.round(r.width) };
            }),
          ),
        );
        expect(cols.length).toBeGreaterThan(0);
        const same = (xs: number[], what: string) =>
          expect(Math.max(...xs) - Math.min(...xs), what).toBeLessThanOrEqual(1);
        for (const type of ['label', 'id', 'status']) {
          const c = cols.filter((x) => x.type === type);
          if (c.length) same(c.map((x) => x.width), `${type} 열 폭`);
        }
        same(cols.filter((x) => x.first).map((x) => x.left), '첫 열 시작 위치');
        same(cols.filter((x) => x.last).map((x) => x.right), '마지막 열 끝 위치');
        same(cols.filter((x) => x.last && x.type === 'status').map((x) => x.left), 'status 열 시작 위치');
      });

      test('섹션 탭 줄 양 끝이 본문 폭과 일치', async ({ page }, info) => {
        test.skip(info.project.name === 'mobile', '모바일은 탭 줄을 가로 스크롤');
        for (const width of [1280, 1600]) {
          await page.setViewportSize({ width, height: 800 });
          await open(page, p.path);
          const r = await page.evaluate(() => {
            const as = [...document.querySelectorAll('nav.scroll a')].map((a) => a.getBoundingClientRect());
            const c = document.querySelector('#background .wrap')!.getBoundingClientRect();
            return { nl: as[0].left, nr: as[as.length - 1].right, cl: c.left, cr: c.right };
          });
          expect(Math.abs(r.nl - r.cl), `${width}px 왼쪽 끝`).toBeLessThanOrEqual(1);
          expect(Math.abs(r.nr - r.cr), `${width}px 오른쪽 끝`).toBeLessThanOrEqual(1);
        }
      });

      test('섹션 링크가 모두 본문을 가리킴', async ({ page }) => {
        await open(page, p.path);
        const missing = await page.$$eval('nav.scroll a', (as) =>
          as.map((a) => a.getAttribute('href')!).filter((h) => !document.querySelector(h)),
        );
        expect(missing).toEqual([]);
      });

      test('PDF에서 페이지마다 탭 링크가 섹션으로 연결', async ({ page }, info) => {
        test.skip(info.project.name === 'mobile', 'PDF는 화면 크기와 무관');
        await open(page, p.path);
        const ids = await page.$$eval('nav.scroll a', (as) => as.map((a) => a.getAttribute('href')!.slice(1)));
        const pdf = (await page.pdf({ preferCSSPageSize: true })).toString('latin1');
        // 첫 페이지에는 탭 없음, 섹션 페이지마다 탭 한 벌
        expect(pdf.match(/\/Subtype\s*\/Link/g)?.length ?? 0).toBe(ids.length * ids.length);
        for (const id of ids) expect(pdf, `#${id} 이동 위치`).toMatch(new RegExp(`/Dest\\s*/${id}\\b`));
        expect(pdf.match(/\/Type\s*\/Page\b/g)?.length ?? 0).toBeGreaterThanOrEqual(ids.length + 1);
      });

      test('전체 화면 캡처', async ({ page }, info) => {
        await open(page, p.path);
        await info.attach('full-page', {
          body: await page.screenshot({ fullPage: true }),
          contentType: 'image/png',
        });
      });
    }
  });
}
