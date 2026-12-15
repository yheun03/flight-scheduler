import { test, expect } from '@playwright/test';

test('SSR returns the main content and hydration preserves assignment, save and undo', async ({ page, request }) => {
    const response = await request.get('/');
    expect(response.ok()).toBeTruthy();
    expect(await response.text()).toContain('로테이션 시뮬레이터');
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'warning' && /hydration/i.test(message.text())) errors.push(message.text()); });
    await page.goto('/');
    await expect(page.getByLabel('시간표 데이터셋').locator('option')).toHaveCount(2);
    const selected = page.getByLabel('선택한 운항편 배정 기체');
    await expect(selected).toHaveValue('HL8701');
    await selected.selectOption('HL8702');
    await page.getByRole('button', { name: '로컬 저장', exact: true }).click();
    await expect.poll(() => page.evaluate(() => {
        const saved = JSON.parse(localStorage.getItem('flight-scheduler-save')!);
        return saved.assignments.some((a: { aircraftId: string }) => a.aircraftId === 'HL8702');
    })).toBeTruthy();
    await page.reload();
    await expect(selected).toHaveValue('HL8702');
    await selected.selectOption('HL8703');
    await selected.blur();
    await page.keyboard.press('Meta+z');
    await expect(selected).toHaveValue('HL8702');
    await page.getByText('더 보기', { exact: true }).click();
    await page.getByRole('button', { name: '운항 검증', exact: true }).click();
    await expect(page.getByRole('dialog', { name: '운영 결과' })).toBeVisible();
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'PNG 저장', exact: true }).click();
    expect((await download).suggestedFilename()).toBe('flight-scheduler-result.png');
    await page.keyboard.press('Escape');
    await expect(page.getByText('더 보기', { exact: true })).toBeFocused();
    expect(errors).toEqual([]);
});

test('scenario, search, catalog and saved answer remain usable', async ({ page }) => {
    await page.goto('/');
    await page.getByLabel('시간표 데이터셋').selectOption({ label: '파라타항공 주간 운항' });
    await expect(page.getByRole('heading', { level: 1 })).toContainText('파라타항공');
    await page.getByText('더 보기', { exact: true }).click();
    await page.getByRole('button', { name: '정답 보기' }).click();
    await expect(page.getByRole('status')).toContainText('정답 배정 적용 완료', { timeout: 1000 });
    await page.getByRole('button', { name: '항공사별 운항 편명', exact: true }).click();
    await expect(page.getByRole('heading', { name: '항공사별 주간 운항 노선' })).toBeVisible();
    await expect(page.getByRole('group', { name: '항공사 선택' }).getByRole('button')).toHaveCount(2);
    await expect(page.getByRole('group', { name: '항공사 선택' }).getByRole('button')).toHaveText([/에어프레미아/, /파라타항공/]);
    await expect.poll(() => page.locator('.flight-catalog__logo img').first().evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
    await page.getByRole('button', { name: '운항 스케줄', exact: true }).click();
    await page.getByRole('button', { name: '운항 카드 선택', exact: true }).click();
    await page.getByLabel('운항 카드 검색').fill('no-such-flight');
    await expect(page.locator('.rotation-picker__list > button')).toHaveCount(0);
});

for (const width of [360, 640, 768, 900, 901, 1023, 1024, 1280, 1920]) {
    for (const theme of ['light', 'dark']) {
        test(`layout and theme ${width}px ${theme}`, async ({ page }) => {
            await page.setViewportSize({ width, height: 960 });
            await page.goto('/');
            await page.getByLabel('화면 테마').selectOption(theme);
            await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
            const sizes = await page.evaluate(() => ({ viewport: innerWidth, content: document.documentElement.scrollWidth }));
            expect(sizes.content).toBeLessThanOrEqual(sizes.viewport);
            const header = page.locator('.topbar');
            const logo = await header.locator('.app-logo').boundingBox();
            const themeControl = await header.getByLabel('화면 테마').boundingBox();
            const help = await header.getByRole('button', { name: '플레이 가이드', exact: true }).boundingBox();
            for (const box of [themeControl, help]) {
                expect(box!.y).toBeLessThan(logo!.y + logo!.height);
                expect(box!.y + box!.height).toBeGreaterThan(logo!.y);
            }
            await page.screenshot({ path: `test-results/layout-${width}-${theme}.png`, animations: 'disabled' });
            await page.getByRole('button', { name: '게임 도움말', exact: true }).click();
            const dialog = page.locator('dialog:modal');
            await expect(dialog).toBeVisible();
            const rect = await dialog.boundingBox();
            expect(rect!.x).toBeGreaterThanOrEqual(0);
            expect(rect!.x + rect!.width).toBeLessThanOrEqual(width + 1);
            await page.screenshot({ path: `test-results/dialog-${width}-${theme}.png`, animations: 'disabled' });
            await page.keyboard.press('Escape');
            await page.reload();
            await expect(page.getByLabel('화면 테마')).toHaveValue(theme);
        });
    }
}


test('system theme tracks the OS and explicit choice survives changes and reload', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/');
    await expect(page.getByLabel('화면 테마')).toBeEnabled();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.emulateMedia({ colorScheme: 'light' });
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.getByLabel('화면 테마').selectOption('dark');
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.emulateMedia({ colorScheme: 'light' });
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.reload();
    await expect(page.getByLabel('화면 테마')).toHaveValue('dark');
});

test('blocked storage falls back to system theme and reports save failure', async ({ page }) => {
    await page.addInitScript(() => {
        Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Storage blocked', 'SecurityError'); } });
    });
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/');
    await expect(page.getByLabel('화면 테마')).toBeEnabled();
    await page.getByLabel('화면 테마').selectOption('light');
    await expect(page.getByLabel('화면 테마')).toHaveValue('system');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.getByRole('button', { name: '로컬 저장', exact: true }).click();
    await expect(page.getByRole('alert')).toContainText('저장할 수 없습니다');
});


for (const [airline, count] of [['에어프레미아', 114], ['파라타항공', 140]] as const) {
    test(`${airline} applies its saved answer immediately and supports undo`, async ({ page }) => {
        const workers: string[] = [];
        page.on('worker', worker => workers.push(worker.url()));
        await page.goto('/');
        await page.getByLabel('시간표 데이터셋').selectOption({ label: `${airline} 주간 운항` });
        await expect(page.getByRole('heading', { level: 1 })).toContainText(airline);
        await page.getByText('더 보기', { exact: true }).click();
        await page.getByRole('button', { name: '정답 보기', exact: true }).click();
        await expect(page.getByRole('status')).toContainText(`${count}편 배정 / 연결 검토 0건`, { timeout: 1000 });
        expect(workers).toEqual([]);
        await page.getByRole('button', { name: '로컬 저장', exact: true }).click();
        const answer = await page.evaluate(() => JSON.parse(localStorage.getItem('flight-scheduler-save')!));
        expect(answer.assignments).toHaveLength(count);
        expect(answer.datasetId).toContain('20261214');
        expect(answer.repeat).toBe(false);
        await page.keyboard.press('Meta+z');
        await page.getByRole('button', { name: '로컬 저장', exact: true }).click();
        expect(await page.evaluate(() => JSON.parse(localStorage.getItem('flight-scheduler-save')!).assignments.length)).toBe(3);
        await page.reload();
        await page.getByText('더 보기', { exact: true }).click();
        await page.getByRole('button', { name: '정답 보기', exact: true }).click();
        await expect(page.getByRole('status')).toContainText(`${count}편 배정 / 연결 검토 0건`, { timeout: 1000 });
        expect(workers).toEqual([]);
    });
}


for (const width of [360, 1280]) {
    for (const [airline, count, lateFlights] of [
        ['에어프레미아', 114, ['YP602-BKK-ICN', 'YP102-LAX-ICN', 'YP112-SFO-ICN', 'YP152-HNL-ICN', 'YP132-EWR-ICN', 'YP136-IAD-ICN']],
        ['파라타항공', 140, ['WE202-DAD-ICN', 'WE272-HAN-ICN']],
    ] as const) {
        test(`${airline} wraps Sunday flights into the first Monday at ${width}px`, async ({ page }) => {
            await page.setViewportSize({ width: 1280, height: 900 });
            await page.goto('/');
            await page.getByLabel('시간표 데이터셋').selectOption({ label: `${airline} 주간 운항` });
            await page.getByText('더 보기', { exact: true }).click();
            await page.getByRole('button', { name: '정답 보기', exact: true }).click();
            await page.setViewportSize({ width, height: 900 });
            const timeline = page.locator('.timeline');
            const uniqueFlights = await timeline.locator('.flight-block').evaluateAll(elements =>
                new Set(elements.map(element => element.getAttribute('data-rotation-id'))).size);
            expect(uniqueFlights).toBe(count);
            await expect(timeline.locator('.timeline__date')).toHaveCount(7);
            await expect(timeline.locator('.timeline__date').first()).toContainText('월');
            await expect(timeline.locator('.timeline__date').last()).toContainText('일');
            await expect(timeline).not.toContainText('다음 주');
            await expect(timeline.locator('.timeline__date--weekend')).toHaveCount(2);
            for (const flight of lateFlights) {
                const block = timeline.locator(`[data-rotation-id="2026-12-20-${flight}"][data-week-offset="1"]`);
                await block.scrollIntoViewIfNeeded();
                await expect(block).toBeInViewport();
                const bounds = await block.evaluate(element => {
                    const box = element.getBoundingClientRect();
                    const track = element.closest('.timeline__track')!.getBoundingClientRect();
                    return { width: box.width, end: box.right, trackEnd: track.right,
                        left: parseFloat((element as HTMLElement).style.left) };
                });
                expect(bounds.left).toBeLessThan(100 / 7);
                expect(bounds.width).toBeGreaterThan(0);
                expect(bounds.end).toBeLessThanOrEqual(bounds.trackEnd + 1);
            }
            if (airline === '에어프레미아') {
                const copies = timeline.locator('[data-rotation-id="2026-12-20-YP101-ICN-LAX"]');
                await expect(copies).toHaveCount(2);
                const head = copies.and(page.locator('[data-week-offset="1"]'));
                const tail = copies.and(page.locator('[data-week-offset="0"]'));
                const styles = await head.evaluate(element => ({
                    start: parseFloat((element as HTMLElement).style.left),
                    width: parseFloat((element as HTMLElement).style.width),
                }));
                expect(styles.start).toBe(0);
                // Sunday ICN departure arrives Monday 00:20 KST and is ready at 01:20.
                expect(styles.width).toBeCloseTo(80 / (7 * 24 * 60) * 100, 4);
                const sundayEnd = await tail.evaluate(element =>
                    parseFloat((element as HTMLElement).style.left) + parseFloat((element as HTMLElement).style.width));
                expect(sundayEnd).toBeCloseTo(100, 4);
                expect(await head.locator('.flight-block__segment--0').evaluate(element => Number(getComputedStyle(element).flexGrow))).toBe(1200000);
                expect(await head.locator('.flight-block__segment--3').evaluate(element => Number(getComputedStyle(element).flexGrow))).toBe(3600000);
                await head.scrollIntoViewIfNeeded();
                await head.click();
                await expect(head).toHaveAttribute('aria-pressed', 'true');
                await expect(tail).toHaveAttribute('aria-pressed', 'true');
                await expect(page.getByRole('dialog', { name: /YP101/ })).toContainText('12. 21.');
                await page.keyboard.press('Escape');
            }
            const borders = await timeline.locator('.timeline__track').first().evaluate(element => {
                const style = getComputedStyle(element);
                return { days: Number(style.getPropertyValue('--timeline-days')), sizes: style.backgroundSize };
            });
            expect(borders.days).toBe(7);
            expect(borders.sizes).not.toBe('auto');
            expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
            await page.getByRole('button', { name: '로컬 저장', exact: true }).click();
            expect(await page.evaluate(() => JSON.parse(localStorage.getItem('flight-scheduler-save')!).assignments.length)).toBe(count);
            await page.getByLabel('시간표 데이터셋').selectOption({ label: `${airline === '에어프레미아' ? '파라타항공' : '에어프레미아'} 주간 운항` });
            await expect(timeline.locator('.timeline__date')).toHaveCount(7);
        });
    }
}


test('legacy scenario links become a clean URL and only the two airlines can be selected', async ({ page }) => {
    await page.goto('/?airline=airpremia&scenario=airpremia-weekly-20261122-v2-legs');
    await expect(page.getByLabel('시간표 데이터셋')).toBeEnabled();
    await expect.poll(() => new URL(page.url()).search).toBe('');
    await expect(page.getByLabel('시간표 데이터셋').locator('option')).toHaveText(['에어프레미아 주간 운항', '파라타항공 주간 운항']);
    await page.getByRole('button', { name: '시나리오와 난이도', exact: true }).click();
    const levels = page.locator('.level-list');
    await expect(levels.locator('article')).toHaveCount(2);
    await expect(levels.locator('h3')).toHaveText(['에어프레미아', '파라타항공']);
    await levels.locator('article').filter({ hasText: '파라타항공' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText('파라타항공');
    expect(new URL(page.url()).search).toBe('');
    await expect(page.locator('.sidebar').getByRole('button', { name: '운영 결과', exact: true })).toHaveCount(0);
    await page.getByRole('button', { name: '데이터 출처와 검증 범위', exact: true }).click();
    const sourcesDialog = page.getByRole('dialog');
    await expect(sourcesDialog.locator('.source-card')).toHaveCount(6);
    await expect(sourcesDialog).toContainText('에어프레미아 국제선 114편');
    await expect(sourcesDialog).toContainText('파라타항공 국제선 110편');
    await expect(sourcesDialog).not.toContainText('11월 16일');
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: '플레이 가이드', exact: true }).click();
    await expect(page.getByRole('dialog')).toContainText('운항 시간표는 2026년 12월 15일 기준으로 맞췄습니다.');
});
