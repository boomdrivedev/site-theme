// The look of each act on the reference review, which links acts.css and
// no other stylesheet: each scenario of specs/act-look, drawn in Chromium.

import { describe, expect, setDefaultTimeout, test } from 'bun:test';
import type { Page } from 'playwright';
import { session } from './serve';

setDefaultTimeout(30_000);
const browser = session();

// The colour a token resolves to on the page, as the browser computes it.
const token = (page: Page, name: string) =>
  page.evaluate((name) => {
    const probe = document.createElement('div');
    probe.style.color = `var(${name})`;
    document.body.append(probe);
    const colour = getComputedStyle(probe).color;
    probe.remove();
    return colour;
  }, name);

const style = (page: Page, selector: string, property: string) =>
  page.$eval(selector, (e, property) => getComputedStyle(e).getPropertyValue(property), property);

const box = (page: Page, selector: string) =>
  page.$eval(selector, (e) => {
    const { top, bottom, left, right } = e.getBoundingClientRect();
    return { top, bottom, left, right };
  });

const transparent = 'rgba(0, 0, 0, 0)';

describe('act look', () => {
  test('the walked paragraph is marked', async () => {
    const page = await browser.open('/review.html');
    await page.keyboard.press('ArrowDown');
    const accent = await token(page, '--ap-accent');
    expect(await style(page, '[data-ap-paragraph="2"]', 'border-left-color')).toBe(accent);
    expect(await style(page, '[data-ap-paragraph="2"]', 'border-left-style')).toBe('solid');
    for (const n of [1, 3])
      expect(await style(page, `[data-ap-paragraph="${n}"]`, 'border-left-color')).toBe(transparent);
  });

  test('a closed note with words shows as a draft', async () => {
    const page = await browser.open('/review.html');
    await page.keyboard.press('Enter');
    expect(await style(page, 'form[data-ap-note="1"]', 'display')).toBe('grid');
    await page.keyboard.type('Too long');
    await page.keyboard.press('Escape');
    expect(await style(page, '[data-ap-paragraph="1"]', 'border-left-style')).toBe('dashed');
    expect(await style(page, '[data-ap-paragraph="2"]', 'border-left-style')).toBe('solid');
    expect(await style(page, 'form[data-ap-note="1"]', 'display')).toBe('none');
  });

  test('a waiting accept', async () => {
    const page = await browser.open('/review.html');
    await page.keyboard.press('y');
    await page.waitForSelector('[data-ap-wait]');
    expect(await page.locator('[data-ap-wait]').count()).toBe(1);
    expect(await page.locator('[data-ap-answers] [data-ap-wait]').count()).toBe(1);
    const lines = await page.$$eval('[data-ap-wait] [data-ap-line]', (all) =>
      all.map((e) => [e.getAttribute('data-ap-line'), e.textContent]),
    );
    expect(lines.map(([line]) => line)).toEqual(['do', 'key', 'left']);
    expect(lines[0][1]).toBe('Touch your security key to accept.');
    expect(lines[1][1]).toBe('YubiKey 5C on your keyring · security key');
    expect(lines[2][1]).toMatch(/^\d+:\d\d left$/);
    const [doing, key, left, cancel] = await Promise.all(
      ['do', 'key', 'left']
        .map((line) => box(page, `[data-ap-wait] [data-ap-line="${line}"]`))
        .concat(box(page, '[data-ap-wait] [data-ap-cancel]')),
    );
    expect(doing.bottom).toBeLessThanOrEqual(key.top);
    expect(key.bottom).toBeLessThanOrEqual(left.top);
    expect(cancel.left).toBeGreaterThan(left.left);
    expect(cancel.top).toBeLessThan(left.bottom);
    expect(cancel.bottom).toBeGreaterThan(left.top);
    expect(await page.locator('[data-ap-wait] [data-ap-cancel]').textContent()).toBe('Cancel esc');
    const esc = page.locator('[data-ap-wait] [data-ap-cancel] kbd');
    expect(await esc.textContent()).toBe('esc');
    expect(await esc.isVisible()).toBe(false);
    await page.keyboard.down('Control');
    expect(await esc.isVisible()).toBe(true);
    await page.keyboard.up('Control');
    for (const act of ['send', 'accept', 'send-back', 'drop']) {
      expect(await page.locator(`[data-ap-act="${act}"]`).isVisible()).toBe(false);
    }
  });

  test("a control's key at rest and while ⌘ or Ctrl is held", async () => {
    const page = await browser.open('/review.html');
    await page.keyboard.press('Enter');
    const controls = ['send', 'accept', 'send-back', 'drop']
      .map((act) => `[data-ap-act="${act}"]`)
      .concat('form[data-ap-note="1"] button');
    const before = await Promise.all(controls.map((control) => box(page, control)));
    for (const control of controls) expect(await style(page, `${control} kbd`, 'display')).toBe('none');
    await page.keyboard.down('Control');
    for (const [i, control] of controls.entries()) {
      const at = await box(page, control);
      expect(at).toEqual(before[i]);
      expect(await style(page, `${control} kbd`, 'display')).not.toBe('none');
      const key = await box(page, `${control} kbd`);
      expect(key.top).toBeLessThan(at.top);
      expect(key.bottom).toBeGreaterThan(at.top);
      expect(key.right).toBeGreaterThan(at.right);
      expect(key.left).toBeLessThan(at.right);
    }
    await page.keyboard.up('Control');
    for (const control of controls) expect(await style(page, `${control} kbd`, 'display')).toBe('none');
    await page.keyboard.press('Escape');
    await page.keyboard.press('?');
    const sheet = page.locator('dialog[data-ap-keys] kbd');
    expect(await sheet.count()).toBeGreaterThan(0);
    for (const kbd of await sheet.all()) expect(await kbd.isVisible()).toBe(true);
  });

  test('a failed accept', async () => {
    const page = await browser.open('/review.html?fails=timeout');
    await page.keyboard.press('y');
    await page.waitForSelector('[data-ap-wait] [data-ap-line="why"]');
    const lines = await page.$$eval('[data-ap-wait] [data-ap-line]', (all) =>
      all.map((e) => [e.getAttribute('data-ap-line'), e.textContent]),
    );
    expect(lines).toEqual([
      ['why', 'The signature timed out.'],
      ['next', 'Try again, then touch your key when it blinks.'],
      ['program', 'operation timed out'],
    ]);
    const [why, next, program] = await Promise.all(
      ['why', 'next', 'program'].map((line) => box(page, `[data-ap-wait] [data-ap-line="${line}"]`)),
    );
    expect(why.bottom).toBeLessThanOrEqual(next.top);
    expect(next.bottom).toBeLessThanOrEqual(program.top);
    const mono = await page.evaluate(() => {
      const probe = document.createElement('p');
      probe.style.fontFamily = 'var(--ap-font-mono)';
      document.body.append(probe);
      const face = getComputedStyle(probe).fontFamily;
      probe.remove();
      return face;
    });
    expect(await style(page, '[data-ap-line="program"]', 'font-family')).toBe(mono);
    expect(await style(page, '[data-ap-line="next"]', 'font-family')).not.toBe(mono);
    const size = async (line: string) => parseFloat(await style(page, `[data-ap-line="${line}"]`, 'font-size'));
    expect(await size('program')).toBeLessThan(await size('next'));
    expect(await size('program')).toBeLessThan(await size('why'));
  });

  test('a page that links acts.css alone', async () => {
    const page = await browser.open('/review.html');
    const sheets = await page.evaluate(() =>
      [...document.styleSheets].map((sheet) => new URL(sheet.href ?? '', location.href).pathname),
    );
    expect(sheets).toEqual(['/theme/acts.css']);
    expect(await page.evaluate(() => document.querySelectorAll('style, [style]').length)).toBe(0);
    expect(await style(page, 'html', 'background-color')).toBe(await token(page, '--ap-bg'));
    expect(await style(page, 'html', 'background-color')).not.toBe(transparent);
    await page.keyboard.press('y');
    await page.waitForSelector('[data-ap-wait]');
    expect(await style(page, '[data-ap-line="do"]', 'color')).toBe(await token(page, '--ap-fg'));
  });

  test('the wait in each theme', async () => {
    const colours: string[] = [];
    for (const theme of ['dark', 'light']) {
      const page = await browser.open(`/review.html?theme=${theme}`);
      await page.keyboard.press('y');
      await page.waitForSelector('[data-ap-wait]');
      const colour = await style(page, '[data-ap-wait] [data-ap-line="do"]', 'color');
      expect(colour).toBe(await token(page, '--ap-fg'));
      colours.push(colour);
    }
    expect(colours[0]).not.toBe(colours[1]);
  });
});
