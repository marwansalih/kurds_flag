// @ts-check
// The simpler layout for everyone: one start button, on the picture; Save only once there is a photo or video; one
// green button at a time; words under the tool icons; and the save window asks one thing at a time (first Save, then
// the next steps).
const path = require('node:path');
const { test, expect, open, FIX, LANGS } = require('./helpers');

/** @param {string} lang */
const texts = (lang) => require(`../i18n/${lang}.json`);
/** The background colour of an element. @param {import('@playwright/test').Locator} l */
const bg = (l) => l.evaluate((e) => getComputedStyle(e).backgroundColor);

test.beforeEach(({ page }) => open(page));

test('one start button, on the picture; Save once there is a photo; one green button at a time', async ({ page }) => {
  // Before a photo: one way in, the privacy promise under the picture, and no Save yet: only the sample face is there.
  await expect(page.locator('label[for=file]:visible')).toHaveCount(1);
  await expect(page.locator('#addPill')).toBeVisible();
  await expect(page.locator('#safe')).toBeVisible();
  for (const id of ['ex', 'pngBtn', 'storyBtn', 'gifBtn', 'vidBtn']) await expect(page.locator(`#${id}`)).toBeHidden();
  await expect(page.locator('footer .say')).toBeHidden(); // the promise once: the footer keeps only Privacy
  await expect(page.locator('#privBtn')).toBeVisible();
  const green = await bg(page.locator('#addPill'));
  // Animate doesn't bring Save either.
  await page.locator('.sw:has(#anim)').click();
  await expect(page.locator('#anim')).toBeChecked();
  await expect(page.locator('#ex')).toBeHidden();
  // With a photo: the camera button changes it, the promise stays in the footer, and Save shows, Picture green.
  await page.setInputFiles('#file', path.join(FIX, 'photo.jpg'));
  await expect(page.locator('#media')).toContainText('photo.jpg');
  await expect(page.locator('#addPill')).toBeHidden();
  await expect(page.locator('#chgPill')).toBeVisible();
  await expect(page.locator('#safe')).toBeHidden();
  await expect(page.locator('footer .say')).toBeVisible();
  for (const id of ['ex', 'pngBtn', 'storyBtn', 'gifBtn', 'vidBtn']) await expect(page.locator(`#${id}`)).toBeVisible();
  expect(await bg(page.locator('#pngBtn'))).toBe(green);
});

test('the save window asks one thing at a time: first Save, then the next steps', async ({ page }) => {
  await page.setInputFiles('#file', path.join(FIX, 'photo.jpg'));
  await expect(page.locator('#media')).toContainText('photo.jpg');
  await page.click('#pngBtn');
  await expect(page.locator('#ovSave')).toBeEnabled();
  await expect(page.locator('#next')).toBeHidden();
  await Promise.all([page.waitForEvent('download'), page.click('#ovSave')]);
  await expect(page.locator('#next')).toBeVisible();
  await expect(page.locator('#next strong')).toBeVisible(); // Now set it as your profile picture
  await page.click('#ovClose');
  // A Story too, without the profile-picture line.
  await page.click('#storyBtn');
  await expect(page.locator('#ovSave')).toBeEnabled();
  await expect(page.locator('#next')).toBeHidden();
  await Promise.all([page.waitForEvent('download'), page.click('#ovSave')]);
  await expect(page.locator('#next')).toBeVisible();
  await expect(page.locator('#next strong')).toBeHidden();
});

test('the play button says what it will do', async ({ page }) => {
  await page.setInputFiles('#file', path.join(FIX, 'clip.webm'));
  await expect(page.locator('#media')).toContainText('clip.webm');
  const play = page.locator('#play');
  await expect(play).toBeVisible();
  const now = (await play.innerText()).trim();
  expect(['Play', 'Pause']).toContain(now);
  await play.click();
  await expect(play).toHaveAccessibleName(now === 'Pause' ? 'Play' : 'Pause');
});

test.describe('on a 390 × 844 phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  for (const lang of Object.keys(LANGS)) {
    test(`the tools are named by the words under them, in one row, and More options sits above the Save bar (${lang})`, async ({ page }) => {
      await page.selectOption('#lang', lang);
      const T = texts(lang);
      const tops = [];
      for (const [id, word] of [
        ['undo', T.a_undo],
        ['redo', T.a_redo],
        ['cmp', T.compare],
        ['crop', T.shape],
      ]) {
        const b = page.locator(`#${id}`);
        await expect(b).toHaveAccessibleName(word);
        tops.push(Math.round((await b.boundingBox())?.y ?? -1));
      }
      expect(new Set(tops).size).toBe(1);
      await expect(page.locator('#cmp')).toHaveAccessibleDescription(T.a_cmp);
      await expect(page.locator('#crop')).toHaveAccessibleDescription(T.a_crop);
      // With a photo, the frames, More options and the Save bar fit on the first screen.
      await page.setInputFiles('#file', path.join(FIX, 'photo.jpg'));
      await expect(page.locator('#media')).toContainText('photo.jpg');
      const more = await page.locator('#moreBtn').boundingBox();
      const bar = await page.locator('#ex').boundingBox();
      expect((more?.y ?? 0) + (more?.height ?? 0)).toBeLessThanOrEqual(bar?.y ?? 0);
      expect((bar?.y ?? 0) + (bar?.height ?? 0)).toBeLessThanOrEqual(844 + 1);
    });
  }
});
