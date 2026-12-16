import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }, testInfo) => {
    if (testInfo.tags.includes('@guide')) return;
    await page.addInitScript(() => {
        const today = new Date();
        try {
            localStorage.setItem('flight-guide-hidden-date', `${today.getFullYear()}-${today.getMonth() + 1}-${today.getDate()}`);
        } catch {
            // Storage availability is covered separately.
        }
    });
});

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
    await page.getByRole('button', { name: '운항 검증', exact: true }).click();
    await expect(page.getByRole('dialog', { name: '운영 결과' })).toBeVisible();
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'PNG 저장', exact: true }).click();
    expect((await download).suggestedFilename()).toBe('flight-scheduler-result.png');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: '운항 검증', exact: true })).toBeFocused();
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
    if (page.viewportSize()!.width < 1280) await page.getByRole('button', { name: '운항 카드 선택', exact: true }).click();
    await page.getByLabel('운항 카드 검색').fill('no-such-flight');
    await expect(page.locator('.rotation-picker__list > button')).toHaveCount(0);
});

for (const width of [360, 640, 768, 900, 901, 1023, 1024, 1280, 1920]) {
    for (const theme of ['light', 'dark']) {
        test(`layout and theme ${width}px ${theme}`, async ({ page }) => {
            await page.setViewportSize({ width, height: 960 });
            await page.goto('/');
            await page.getByRole('group', { name: '화면 테마', exact: true }).getByRole('button', { name: theme === 'light' ? '라이트' : '다크', exact: true }).click();
            await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
            const sizes = await page.evaluate(() => ({ viewport: innerWidth, content: document.documentElement.scrollWidth }));
            expect(sizes.content).toBeLessThanOrEqual(sizes.viewport);
            const header = page.locator('.topbar');
            const logo = await header.locator('.app-logo').boundingBox();
            const themeControl = await header.getByRole('group', { name: '화면 테마', exact: true }).boundingBox();
            await expect(header.getByText('브라우저 로컬 플레이')).toHaveCount(0);
            await expect(header.getByRole('button', { name: '플레이 가이드', exact: true })).toHaveCount(0);
            for (const box of [themeControl]) {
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
            await expect(page.getByRole('group', { name: '화면 테마', exact: true }).getByRole('button', { name: theme === 'light' ? '라이트' : '다크', exact: true })).toHaveAttribute('aria-pressed', 'true');
        });
    }
}


test('theme toggle saves the selected theme and keeps dark navigation dark', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/');
    const toggle = page.getByRole('group', { name: '화면 테마', exact: true });
    await expect(toggle.getByRole('button', { name: '다크', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.sidebar')).toHaveCSS('background-color', 'rgb(14, 16, 20)');
    await toggle.getByRole('button', { name: '라이트', exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.reload();
    await expect(toggle.getByRole('button', { name: '라이트', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await toggle.getByRole('button', { name: '다크', exact: true }).click();
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('blocked storage keeps the theme usable and reports save failure', async ({ page }) => {
    await page.addInitScript(() => {
        Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Storage blocked', 'SecurityError'); } });
    });
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/');
    await page.getByRole('dialog', { name: '플레이 가이드', exact: true }).getByRole('button', { name: '확인', exact: true }).click();
    await page.getByRole('group', { name: '화면 테마', exact: true }).getByRole('button', { name: '라이트', exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.getByRole('button', { name: '로컬 저장', exact: true }).click();
    await expect(page.getByRole('alert')).toContainText('저장할 수 없습니다');
});


for (const [airline, count] of [['에어프레미아', 116], ['파라타항공', 166]] as const) {
    test(`${airline} applies its saved answer immediately and supports undo`, async ({ page }) => {
        const workers: string[] = [];
        page.on('worker', worker => workers.push(worker.url()));
        await page.goto('/');
        await page.getByLabel('시간표 데이터셋').selectOption({ label: `${airline} 주간 운항` });
        await expect(page.getByRole('heading', { level: 1 })).toContainText(airline);
        if (airline === '파라타항공') {
            await expect(page.locator('.timeline__aircraft strong')).toHaveText(['HL8709', 'HL8714', 'HL8768', 'HL8741', 'HL8742', 'HL8788']);
            await expect(page.getByLabel('선택한 운항편 배정 기체').locator('option')).toHaveCount(7);
        }
        await page.getByText('더 보기', { exact: true }).click();
        await page.getByRole('button', { name: '정답 보기', exact: true }).click();
        await expect(page.getByRole('status')).toContainText(`${count}편 배정 / 연결 검토 0건`, { timeout: 1000 });
        expect(workers).toEqual([]);
        await page.getByRole('button', { name: '로컬 저장', exact: true }).click();
        const answer = await page.evaluate(() => JSON.parse(localStorage.getItem('flight-scheduler-save')!));
        expect(answer.assignments.filter((assignment: { rotationId: string }) => !assignment.rotationId.startsWith('ferry:'))).toHaveLength(count);
        expect(answer.datasetId).toContain('weekly-recurring');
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
        ['에어프레미아', 116, ['YP602-BKK-ICN', 'YP102-LAX-ICN', 'YP112-SFO-ICN', 'YP152-HNL-ICN', 'YP132-EWR-ICN', 'YP136-IAD-ICN']],
        ['파라타항공', 166, ['WE202-DAD-ICN', 'WE272-HAN-ICN']],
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
            await expect(timeline.locator('.timeline__date > span')).toHaveText(['월요일', '화요일', '수요일', '목요일', '금요일', '토요일', '일요일']);
            await expect(timeline.locator('.timeline__date').last()).toContainText('일');
            await expect(timeline).not.toContainText('다음 주');
            await expect(timeline.locator('.timeline__date--weekend')).toHaveCount(2);
            for (const flight of lateFlights) {
                const block = timeline.locator(`[data-rotation-id="sun-${flight}"][data-week-offset="1"]`);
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
                const copies = timeline.locator('[data-rotation-id="sun-YP101-ICN-LAX"]');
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
                await expect(page.getByRole('dialog', { name: /YP101/ })).toContainText('월');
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
    await expect(sourcesDialog.locator('.source-card')).toHaveCount(4);
    await expect(sourcesDialog).toContainText('에어프레미아 국제선 116편');
    await expect(sourcesDialog).toContainText('파라타항공 국제선 110편');
    await expect(sourcesDialog).not.toContainText('11월 16일');
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: '게임 도움말', exact: true }).click();
    await expect(page.getByRole('dialog')).toContainText('월요일부터 일요일까지 반복되는 정기 운항표입니다.');
});

for (const width of [390, 1280]) {
    test(`assignment conflicts can be reviewed and fixed in the inspector at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 844 });
        await page.goto('/');
        await expect(page.getByLabel('시간표 데이터셋')).toBeEnabled();
        await page.getByText('더 보기', { exact: true }).click();
        await page.getByRole('button', { name: '정답 보기', exact: true }).click();
        if (page.viewportSize()!.width < 1280) await page.getByRole('button', { name: '운항 카드 선택', exact: true }).click();
        const picker = page.getByRole(width >= 1280 ? 'complementary' : 'dialog', { name: '운항 카드 선택', exact: true });
        await page.getByLabel('배정 상태').selectOption('all');
        await page.getByLabel('운항 카드 검색').fill('YP801');
        await picker.getByRole('button', { name: /^ICN → HKG 월 09:15 YP801/ }).click();
        await page.getByLabel('검색 패널 배정 기체').selectOption('HL8701');
        await expect(picker.locator('.rotation-picker__body')).toBeVisible();
        if (width < 1280) await picker.getByRole('button', { name: '닫기', exact: true }).click();
        await expect(page.getByRole('status')).toContainText(/운영 충돌 [1-9]\d*건/);
        await expect(page.locator('.issue-list li').first()).toContainText('수정 필요');
        await page.getByRole('button', { name: 'YP801 상세', exact: true }).click();
        const inspector = page.locator('.flight-inspector');
        await expect(inspector).toContainText(/이 기체의 운영 충돌 [1-9]\d*건/);
        await page.getByLabel('상세창 배정 기체').selectOption('HL8517');
        await expect(inspector).toBeVisible();
        await expect(inspector).toContainText('이 기체의 운영 충돌이 없습니다.');
        await inspector.getByRole('button', { name: '닫기', exact: true }).click();
        await page.getByRole('button', { name: '되돌리기', exact: true }).click();
        await page.getByRole('button', { name: 'YP801 상세', exact: true }).click();
        await expect(page.getByLabel('상세창 배정 기체')).toHaveValue('HL8701');
        await expect(inspector).toContainText(/이 기체의 운영 충돌 [1-9]\d*건/);
    });
}

test('consecutive drops keep the panel and filters available', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 960 });
    await page.goto('/');
    const panel = page.getByRole('complementary', { name: '운항 카드 선택' });
    const search = panel.getByLabel('운항 카드 검색');
    await search.fill('YP');
    const cards = panel.locator('.rotation-picker__list > button');
    const target = page.locator('.timeline__aircraft').first();
    await target.scrollIntoViewIfNeeded();
    const count = await cards.count();
    expect(count).toBeGreaterThan(1);
    for (const removed of [1, 2]) {
        await cards.first().dragTo(target);
        await expect(cards).toHaveCount(count - removed);
        await expect(search).toHaveValue('YP');
        await expect(panel.getByLabel('배정 상태')).toHaveValue('pending');
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('button', { name: '운항 카드 선택' }).click();
    await expect(page.getByLabel('운항 카드 검색')).toHaveValue('YP');
});

test('aircraft and checklist headings stay on one line', async ({ page }) => {
    await page.goto('/');
    await page.getByLabel('시간표 데이터셋').selectOption({ label: '파라타항공 주간 운항' });
    await expect(page.locator('.timeline__aircraft strong').first()).toHaveText('HL8709');
    for (const width of [360, 768, 900, 1280, 1536, 1920]) {
        await page.setViewportSize({ width, height: 900 });
        const sizes = await page.evaluate(() => {
            const corner = document.querySelector<HTMLElement>('.timeline__corner')!;
            const aircraft = document.querySelector<HTMLElement>('.timeline__aircraft')!;
            const headings = document.querySelectorAll<HTMLElement>('.timeline__corner small, #validation-title, #detail-title, #tray-title');
            return {
                aligned: corner.offsetWidth === aircraft.offsetWidth,
                fits: [...headings].every(el => el.scrollWidth <= el.clientWidth && getComputedStyle(el).whiteSpace === 'nowrap'),
                overflow: document.documentElement.scrollWidth > innerWidth,
            };
        });
        expect(sizes).toEqual({ aligned: true, fits: true, overflow: false });
    }
});

test('guide opens on every visit and remains available manually', { tag: '@guide' }, async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-16T12:00:00'));
    await page.goto('/');
    const guide = page.getByRole('dialog', { name: '플레이 가이드', exact: true });
    await expect(guide).toBeVisible();
    await guide.getByRole('button', { name: '확인', exact: true }).click();
    await page.reload();
    await expect(page.getByLabel('시간표 데이터셋')).toBeEnabled();
    await expect(guide).toBeVisible();
    await page.keyboard.press('Escape');
    await page.clock.setFixedTime(new Date('2026-12-17T00:01:00'));
    await page.reload();
    await expect(guide).toBeVisible();
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: '게임 도움말', exact: true }).click();
    await expect(guide).toBeVisible();
});

test('guide suppression expires at local midnight without blocking manual help', { tag: '@guide' }, async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-16T12:00:00'));
    await page.goto('/');
    const guide = page.getByRole('dialog', { name: '플레이 가이드', exact: true });
    await guide.getByRole('checkbox', { name: '오늘 하루 보지 않기', exact: true }).check();
    await expect(guide).toBeVisible();
    await guide.getByRole('button', { name: '확인', exact: true }).click();
    await page.clock.setFixedTime(new Date('2026-12-16T23:59:59'));
    await page.reload();
    await expect(page.getByLabel('시간표 데이터셋')).toBeEnabled();
    await expect(guide).not.toBeVisible();
    await page.getByRole('button', { name: '게임 도움말', exact: true }).click();
    await expect(guide).toBeVisible();
    await guide.getByRole('button', { name: '확인', exact: true }).click();
    await page.clock.setFixedTime(new Date('2026-12-17T00:00:00'));
    await page.reload();
    await expect(guide).toBeVisible();
});

test('legacy guide visit and 30-day suppression do not hide the guide', { tag: '@guide' }, async ({ page }) => {
    await page.addInitScript(() => {
        const today = new Date();
        localStorage.setItem('flight-guide-last-visit', `${today.getFullYear()}-${today.getMonth() + 1}-${today.getDate()}`);
        localStorage.setItem('flight-guide-hidden-until', String(Date.now() + 30 * 86400000));
    });
    await page.goto('/');
    await expect(page.getByRole('dialog', { name: '플레이 가이드', exact: true })).toBeVisible();
});

for (const width of [360, 1280]) {
    test(`modal header and footer stay visible while the body scrolls at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 640 });
        await page.goto('/');
        await page.getByRole('button', { name: '게임 도움말', exact: true }).click();
        const modal = page.getByRole('dialog', { name: '플레이 가이드', exact: true });
        const header = modal.locator('.modal__header');
        const footer = modal.locator('.modal__footer');
        const body = modal.locator('.modal__body');
        const headerBefore = await header.boundingBox();
        const footerBefore = await footer.boundingBox();
        const introBounds = await modal.locator('.modal__intro').boundingBox();
        const checkboxBounds = await footer.getByRole('checkbox', { name: '오늘 하루 보지 않기' }).boundingBox();
        const inset = width <= 640 ? 12 : 24;
        expect(introBounds!.x - headerBefore!.x).toBe(inset);
        expect(checkboxBounds!.x - footerBefore!.x).toBe(inset);
        await expect(footer.getByRole('checkbox', { name: '오늘 하루 보지 않기' })).toBeInViewport();
        await expect(footer.getByRole('button', { name: '확인', exact: true })).toBeInViewport();
        await body.evaluate(element => { element.scrollTop = element.scrollHeight; });
        expect(await body.evaluate(element => element.scrollTop)).toBeGreaterThan(0);
        expect(await header.boundingBox()).toEqual(headerBefore);
        expect(await footer.boundingBox()).toEqual(footerBefore);
        const bodyBounds = await body.boundingBox();
        expect(bodyBounds!.y).toBeGreaterThanOrEqual(headerBefore!.y + headerBefore!.height - 1);
        expect(bodyBounds!.y + bodyBounds!.height).toBeLessThanOrEqual(footerBefore!.y + 1);
        await expect(footer.getByRole('checkbox', { name: '오늘 하루 보지 않기' })).not.toBeChecked();
        await footer.getByRole('button', { name: '확인', exact: true }).click();
    });
}

for (const width of [360, 1280]) {
    test(`all modal types share fixed frames and Korean wrapping at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 400 });
        await page.goto('/');
        await expect(page.getByLabel('시간표 데이터셋')).toBeEnabled();
        const modal = page.locator('dialog:modal');
        async function checkFrame() {
            await expect(modal).toBeVisible();
            const header = modal.locator('.modal__header');
            const footer = modal.locator('.modal__footer');
            const body = modal.locator('.modal__body');
            const headerBefore = await header.boundingBox();
            const footerBefore = await footer.boundingBox();
            await expect(header).toBeInViewport();
            await expect(footer).toBeInViewport();
            await expect(modal).toHaveCSS('word-break', 'keep-all');
            await expect(body).toHaveCSS('overflow-y', 'auto');
            await body.evaluate(element => { element.scrollTop = element.scrollHeight; });
            expect(await header.boundingBox()).toEqual(headerBefore);
            expect(await footer.boundingBox()).toEqual(footerBefore);
            expect(await modal.evaluate(element => element.scrollWidth <= element.clientWidth)).toBeTruthy();
            await page.keyboard.press('Escape');
        }
        for (const name of ['게임 도움말', '시나리오와 난이도', '데이터 출처와 검증 범위', '운항 검증', 'YP652 상세']) {
            await page.getByRole('button', { name, exact: true }).click();
            await checkFrame();
        }
        await page.getByText('더 보기', { exact: true }).click();
        await page.getByRole('button', { name: '수동 페리 계획', exact: true }).click();
        await checkFrame();
    });
}
