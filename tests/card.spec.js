import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const session = {
  access_token: 'test',
  refresh_token: 'test',
  expires_in: 3600,
  expires_at: Math.floor(Date.now() / 1000) + 3600,
  token_type: 'bearer',
  user: { id: 'tester', email: 'test@example.org' },
};
const note = (door) => ({
  id: 'msg' + door,
  door,
  mine: false,
  name: '가나다',
  text: '비공개',
  ink: '#26305e',
  font: 'Gaegu',
});
async function visit(page, options = {}) {
  const state = { rows: [], locked: false, ...options };
  if (state.owner)
    await page.addInitScript(
      (s) => localStorage.setItem('sb-qa-auth-token', JSON.stringify(s)),
      session
    );
  await page.route('**/*', async (route) => {
    const req = route.request(),
      url = new URL(req.url());
    if (url.hostname === '127.0.0.1') return route.continue();
    if (url.hostname !== 'qa.invalid') return route.abort();
    const path = url.pathname.split('/').pop();
    const send = (json, status = 200) => route.fulfill({ json, status });
    const card = { id: 'sample', locked: state.locked };
    switch (path) {
      case 'signup':
        return send(session);
      case 'my_advent_card':
        return send(card);
      case 'shared_advent_card':
        return send(state.missing ? [] : [card]);
      case 'cards':
        state.locked = req.postDataJSON().locked;
        return send([card]);
      case 'card_seen':
        return send([]);
      case 'card_doors':
        return state.fail
          ? send({ code: '42501' }, 403)
          : send(state.rows.map(({ id, door, mine }) => ({ id, door, mine })));
      case 'messages':
        if (req.method() === 'POST') {
          if (state.conflict) {
            state.rows.push(note(1));
            return send({ code: '23505' }, 409);
          }
          state.rows = state.rows
            .filter((r) => !r.mine)
            .concat({ ...req.postDataJSON(), id: 'me', mine: true });
        }
        if (req.method() === 'DELETE')
          state.rows = state.rows.filter(
            (r) => 'eq.' + r.id !== url.searchParams.get('id')
          );
        return send(state.rows.filter((r) => r.mine || state.owner));
      default:
        return send({}, 404);
    }
  });
  await page.goto(state.url ?? (state.owner ? '/?owner=1' : '/?card=sample'));
  return state;
}
const door = (p, n) => p.locator('[data-n="' + n + '"]');
async function write(page) {
  await page.fill('#f-text', '즐거운 연말');
  await page.fill('#f-name', '친구');
  await page.click('#f-save');
}
test.beforeEach(({ page }) => page.setDefaultTimeout(4000));
test('preview toggles 24 doors and Google opens account selector', async ({
  page,
}) => {
  await visit(page, { url: '/' });
  for (let i = 1; i <= 24; i++) {
    await door(page, i).click();
    await expect(door(page, i)).toHaveAttribute('aria-expanded', 'true');
    await door(page, i).click();
    await expect(door(page, i)).toHaveAttribute('aria-expanded', 'false');
  }
  const req = page.waitForRequest('**/auth/v1/authorize?*');
  await page.click('.google-sign-in');
  const params = new URL((await req).url()).searchParams;
  expect(params.get('provider')).toBe('google');
  expect(params.get('prompt')).toBe('select_account');
  expect(params.get('redirect_to')).toMatch(/\?owner=1$/);
});
test('share metadata references an existing image', async ({
  page,
  request,
}) => {
  await visit(page, { url: '/' });
  const image = new URL(
    await page.locator('[property="og:image"]').getAttribute('content')
  );
  expect(image.host).not.toMatch(/your-domain/i);
  expect((await request.get(image.pathname)).headers()['content-type']).toMatch(
    /^image/
  );
});
test('failed loading never offers a blank writable card', async ({ page }) => {
  await visit(page, { fail: true });
  await expect(page.getByRole('status')).toContainText('못했어요');
  await door(page, 1).click();
  await expect(page.locator('form')).toHaveCount(0);
});
test('refresh detects a newly locked card', async ({ page }) => {
  const state = await visit(page);
  await expect(page.locator('#status')).toBeEmpty();
  state.locked = true;
  await page.evaluate(() =>
    document.dispatchEvent(new Event('visibilitychange'))
  );
  await expect(page.locator('#status')).toContainText('마감');
  await door(page, 1).click();
  await expect(page.locator('#m-empty')).toContainText('마감');
});
test('guest validates, saves, edits, moves and deletes', async ({ page }) => {
  await visit(page, { rows: [note(3)] });
  await page.click('#b-all');
  await door(page, 3).click();
  await expect(page.locator('#m-empty')).toContainText('다른 친구');
  await expect(page.locator('body')).not.toContainText('비공개');
  await page.keyboard.press('Escape');
  await door(page, 1).click();
  await page.click('#f-save');
  await expect(page.getByRole('alert')).toBeVisible();
  await write(page);
  await expect(page.locator('#m-text')).toHaveText('즐거운 연말');
  await page.click('#m-edit');
  await page.fill('#f-text', '수정');
  await page.click('#f-save');
  await expect(page.locator('#m-text')).toHaveText('수정');
  await page.click('#m-x');
  await door(page, 2).click();
  await expect(page.locator('#f-text')).toHaveValue('수정');
  await page.click('#f-save');
  await page.click('#m-del');
  await page.click('#m-del');
  await expect(page.locator('#count b')).toHaveText('1');
});
test('full calendar allows guest to revisit own tag', async ({ page }) => {
  await visit(page, {
    rows: Array.from({ length: 24 }, (_, i) => note(i + 1)),
  });
  await page.click('#b-tag');
  await write(page);
  await expect(page.locator('#m-text')).toHaveText('즐거운 연말');
  await page.click('#m-x');
  await page.locator('#tag-list button').first().click();
  await page.click('#m-edit');
  await expect(page.locator('#f-text')).toHaveValue('즐거운 연말');
});
test('keyboard focus stays in modal and returns to door', async ({ page }) => {
  await visit(page);
  await door(page, 1).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#m-x')).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  expect(await page.locator('#modal :focus').count()).toBe(1);
  await page.keyboard.press('Escape');
  await expect(door(page, 1)).toBeFocused();
});
test('owner shares, reads, previews privacy, locks and reopens', async ({
  page,
}) => {
  await visit(page, { owner: true, rows: [note(2)] });
  await expect(page.getByText('친구용 카드 열기')).toHaveAttribute(
    'href',
    /\?card=sample$/
  );
  await page.click('#b-list');
  await expect(page.locator('#m-list')).toContainText('비공개');
  await page.click('#m-x');
  await page.click('#b-as');
  await door(page, 2).click();
  await expect(page.locator('#modal')).not.toContainText('비공개');
  await page.click('#m-x');
  await page.click('#b-as');
  await page.click('#b-lock');
  await expect(page.locator('#b-lock')).toContainText('다시');
  await page.click('#b-lock');
  await expect(page.locator('#b-lock')).toContainText('마감');
});
for (const colorScheme of ['light', 'dark'])
  test(colorScheme + ' layout and accessibility', async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await visit(page, { owner: true, rows: [note(2)] });
    await page.waitForSelector('#b-list');
    for (const width of [320, 390, 834, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      expect(
        await page.evaluate(() => document.body.scrollWidth)
      ).toBeLessThanOrEqual(width);
    }
    for (const view of ['owner', 'form']) {
      if (view === 'form') {
        await door(page, 1).click();
        await page.waitForSelector('form');
      }
      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
        .analyze();
      expect
        .soft(
          violations.map((v) => [
            v.id,
            v.nodes.slice(0, 3).map((n) => [n.target, n.failureSummary]),
          ]),
          view
        )
        .toEqual([]);
    }
  });
test('conflicting save preserves the draft and explains the conflict', async ({
  page,
}) => {
  await visit(page, { conflict: true });
  await door(page, 1).click();
  await write(page);
  await expect(page.getByRole('alert')).toContainText('다른 친구');
  await expect(page.locator('#f-text')).toHaveValue('즐거운 연말');
});
test('pen and font selection are announced', async ({ page }) => {
  await visit(page);
  await door(page, 2).click();
  for (const id of ['#f-ink', '#f-font']) {
    const choice = page.locator(id + ' button').nth(1);
    await choice.click();
    await expect(choice).toHaveAttribute('aria-pressed', 'true');
  }
});
test('missing card explains the invalid link before the calendar', async ({
  page,
}) => {
  await visit(page, { missing: true });
  await expect(page.locator('[role=status]')).toContainText('찾을 수 없어요');
  await expect(page.locator('.door')).toHaveCount(0);
});
test('cancelled Google login offers another attempt', async ({ page }) => {
  await visit(page, { url: '/?error=access_denied' });
  await expect(page.getByRole('alert')).toContainText('Google');
  await expect(page.locator('.google-sign-in')).toBeEnabled();
});
test('opening the owner list cancels a pending door animation', async ({
  page,
}) => {
  await visit(page, { owner: true, rows: [note(3)] });
  await page.waitForSelector('#b-list');
  await page.clock.install();
  await door(page, 1).click();
  await page.click('#b-list');
  await page.clock.fastForward(700);
  await expect(page.locator('#m-list')).toBeVisible();
});
test('owner can remove a guest tag', async ({ page }) => {
  await visit(page, { owner: true, rows: [note(0)] });
  await expect(page.locator('#tag-list')).toContainText('비공개');
  await page.locator('#tag-list button').click();
  await page.click('#m-moddel');
  await page.click('#m-moddel');
  await expect(page.locator('#count b')).toHaveText('0');
});
test('share fallback provides a selectable link when clipboard fails', async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'clipboard', { value: undefined })
  );
  await visit(page, { owner: true });
  await page.getByText('친구 초대 링크 복사').click();
  await expect(page.getByLabel('공유 링크')).toHaveValue(/\?card=sample$/);
});
test('mobile calendar has no horizontal clipping or decoration over the title', async ({
  page,
}) => {
  await visit(page);
  await page.waitForSelector('.house');
  for (const width of [320, 390, 834]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page.evaluate(() => {
        const r = document.createRange();
        r.selectNodeContents(document.querySelector('h1 .a'));
        const title = r.getBoundingClientRect();
        const snow = document.querySelector('.deco').getBoundingClientRect();
        return (
          title.right > snow.left &&
          title.top < snow.bottom &&
          title.bottom > snow.top
        );
      })
    ).toBe(false);
    expect(
      await page.evaluate(() => document.body.scrollWidth)
    ).toBeLessThanOrEqual(width);
  }
});
test('load recovers after a network failure', async ({ page }) => {
  const state = await visit(page, { fail: true });
  await expect(page.locator('#status')).toContainText('못했어요');
  state.fail = false;
  await page.evaluate(() =>
    document.dispatchEvent(new Event('visibilitychange'))
  );
  await expect(page.locator('#status')).toBeEmpty();
  await door(page, 2).click();
  await expect(page.locator('#f-text')).toBeVisible();
});
test('delete confirmation only applies to the originally selected message', async ({
  page,
}) => {
  const state = await visit(page, { owner: true, rows: [note(2)] });
  await door(page, 2).click();
  await page.click('#m-moddel');
  state.rows = [{ ...note(2), id: 'new', text: 'replacement' }];
  await page.evaluate(() =>
    document.dispatchEvent(new Event('visibilitychange'))
  );
  await expect(page.locator('#m-text')).toHaveText('replacement');
  await expect(page.locator('#m-moddel')).not.toContainText('한 번 더');
  await page.click('#m-moddel');
  await expect(page.locator('#m-moddel')).toContainText('한 번 더');
  await expect(page.locator('#m-text')).toHaveText('replacement');
});
test('sign-out failure is surfaced instead of implying success', async ({
  page,
}) => {
  await visit(page, { owner: true });
  await page.route('**/auth/v1/logout*', (r) =>
    r.fulfill({ status: 400, json: { message: 'failed' } })
  );
  await page.click('#b-out');
  await expect(page.locator('#status')).toContainText('로그아웃');
});
test('login preview stays centered and accessible on phones and desktops', async ({
  page,
}) => {
  await visit(page, { url: '/' });
  await page.waitForSelector('#auth');
  for (const width of [320, 390, 834, 860, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    const metrics = await page.evaluate(() => {
      const parent = document
        .querySelector('.welcome-intro')
        .getBoundingClientRect();
      const center = (r) => r.left + r.width / 2;
      const offsets = [
        '.a',
        '.b',
        '.yr',
        '.lead',
        '.google-sign-in',
        '.auth-hint',
      ].map((s) => {
        const el = document.querySelector(s),
          range = document.createRange();
        range.selectNodeContents(el);
        return Math.abs(
          center(parent) -
            center(
              s === '.google-sign-in'
                ? el.getBoundingClientRect()
                : range.getBoundingClientRect()
            )
        );
      });
      return [Math.max(...offsets), document.body.scrollWidth];
    });
    expect(metrics[0]).toBeLessThan(1);
    expect(metrics[1]).toBeLessThanOrEqual(width);
  }
  for (const colorScheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme });
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();
    expect(violations.map((v) => [v.id, v.nodes[0].failureSummary])).toEqual(
      []
    );
  }
});
