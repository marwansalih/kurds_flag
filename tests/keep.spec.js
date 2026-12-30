// @ts-check
// Issue #23: "Keep my edit on this device". Off by default, and nothing goes into IndexedDB until it is on.
// With it on, the edit comes back after a reload, and a video keeps only its settings. Turning it off, Delete saved edit,
// Start over and 30 days without use each delete it. Refused storage turns it off with a message. axe in every language.
const path = require('node:path');
const { test, expect, open, faceDone, addPhoto, FIX, LANGS, seriousProblems, tab } = require('./helpers');

const DAY = 864e5;

/** Names of this site's IndexedDB databases. @param {import('@playwright/test').Page} page */
const databases = (page) => page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name));

/**
 * The saved edit, read without ever creating the database; the photo as its type and size in pixels.
 * @param {import('@playwright/test').Page} page
 */
const savedEdit = (page) =>
  page.evaluate(async () => {
    if (!(await indexedDB.databases()).some((d) => d.name === 'kf-edit')) return null;
    /** @type {IDBDatabase | null} */
    const db = await new Promise((resolve) => {
      const r = indexedDB.open('kf-edit');
      // Deleted meanwhile: don't create it again.
      r.onupgradeneeded = () => r.transaction?.abort();
      r.onsuccess = () => resolve(r.result);
      r.onerror = (e) => {
        e.preventDefault();
        resolve(null);
      };
    });
    if (!db) return null;
    try {
      if (!db.objectStoreNames.contains('edit')) return null;
      /** @type {any} */
      const e = await new Promise((resolve, reject) => {
        const g = db.transaction('edit').objectStore('edit').get('current');
        g.onsuccess = () => resolve(g.result);
        g.onerror = () => reject(g.error);
      });
      if (!e) return null;
      let photo = null;
      if (e.photo) {
        const b = await createImageBitmap(e.photo);
        photo = { type: e.photo.type, w: b.width, h: b.height };
      }
      return { kind: e.kind, name: e.name, at: e.at, photo, settings: e.settings };
    } finally {
      db.close();
    }
  });

/** The preview at 48 × 48, after the next frame. @param {import('@playwright/test').Page} page */
const preview = (page) =>
  page.evaluate(async () => {
    await new Promise((r) => requestAnimationFrame(() => r(null)));
    const c = document.createElement('canvas');
    c.width = c.height = 48;
    const x = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
    x.drawImage(/** @type {HTMLCanvasElement} */ (document.getElementById('cv')), 0, 0, 48, 48);
    return Array.from(x.getImageData(0, 0, 48, 48).data);
  });
/** @param {number[]} a @param {number[]} b */
const meanDiff = (a, b) => a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0) / a.length;

/** Turns the switch on and answers Keep it. @param {import('@playwright/test').Page} page */
async function keepOn(page) {
  await tab(page, 'adjust');
  await page.locator('.sw:has(#keep)').click();
  await expect(page.locator('#keepAsk')).toBeVisible();
  await page.click('#keepYes');
  await expect(page.locator('#keepAsk')).toBeHidden();
}

test('off by default: an edit and a reload leave IndexedDB empty and bring nothing back', async ({ page }) => {
  await open(page);
  await expect(page.locator('#keep')).not.toBeChecked();
  await expect(page.locator('#keepDel')).toBeHidden();
  await addPhoto(page);
  await page.click('.sty[data-s=sun]');
  await page.waitForTimeout(1500); // longer than the save delay
  expect(await databases(page)).toEqual([]);
  await page.reload();
  await expect(page.locator('.sty')).toHaveCount(10);
  await page.waitForTimeout(300);
  expect(await databases(page)).toEqual([]);
  await expect(page.locator('#media')).toBeEmpty();
  await expect(page.locator('#kept')).toBeHidden();
});

test('turning it on asks first; with it on, the photo and its settings come back after a reload', async ({ page }) => {
  await open(page);
  await addPhoto(page);
  await tab(page, 'adjust');
  const sw = page.locator('.sw:has(#keep)'),
    ask = page.locator('#keepAsk');
  // Cancel and Escape leave it off, with nothing stored.
  await sw.click();
  await expect(ask).toBeVisible();
  await expect(ask).toContainText('It is never uploaded.');
  await ask.locator('button[value=no]').click();
  await expect(ask).toBeHidden();
  await sw.click();
  await expect(ask).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(ask).toBeHidden();
  await expect(page.locator('#keep')).not.toBeChecked();
  expect(await databases(page)).toEqual([]);
  // Keep it.
  await keepOn(page);
  await expect(page.locator('#keep')).toBeChecked();
  await expect(page.locator('#keepDel')).toBeVisible();
  await page.click('.sty[data-s=sun]');
  await tab(page, 'text');
  await page.fill('#txt', 'Test 123');
  await tab(page, 'adjust');
  await page.locator('#zoom').fill('150');
  await expect.poll(async () => (await savedEdit(page))?.settings, { timeout: 5000 }).toMatchObject({ style: 'sun', text: 'Test 123', zoom: 1.5 });
  expect(await savedEdit(page)).toMatchObject({ kind: 'image', name: 'photo.jpg', photo: { type: 'image/jpeg' } });
  const before = await preview(page);
  await page.reload();
  await expect(page.locator('#kept')).toBeVisible();
  await expect(page.locator('#keptT')).toHaveText('Your saved edit is back.');
  await expect(page.locator('#media')).toHaveText('photo.jpg');
  await expect(page.locator('#pngBtn')).toBeVisible(); // a photo is back, so Save is too
  await expect(page.locator('#keep')).toBeChecked();
  await expect(page.locator('.sty[data-s=sun]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#txt')).toHaveValue('Test 123');
  await expect(page.locator('#zoom')).toHaveValue('150');
  await expect(page.locator('#undo')).toBeDisabled();
  // The same picture, apart from JPEG compression: face centring doesn't move it again.
  await page.waitForTimeout(500);
  expect(meanDiff(before, await preview(page))).toBeLessThan(2);
});

test('the stored photo is a JPEG of at most 2048 px', async ({ page }) => {
  await open(page);
  // A 3000 × 2000 photo, made in the page.
  const b64 = await page.evaluate(async () => {
    const c = document.createElement('canvas');
    c.width = 3000;
    c.height = 2000;
    const x = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d')),
      g = x.createLinearGradient(0, 0, 3000, 2000);
    g.addColorStop(0, '#c33');
    g.addColorStop(1, '#3c3');
    x.fillStyle = g;
    x.fillRect(0, 0, 3000, 2000);
    const blob = /** @type {Blob} */ (await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.8)));
    let s = '';
    for (const v of new Uint8Array(await blob.arrayBuffer())) s += String.fromCharCode(v);
    return btoa(s);
  });
  await page.setInputFiles('#file', { name: 'big.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(b64, 'base64') });
  await expect(page.locator('#media')).toContainText('big.jpg');
  await faceDone(page);
  await keepOn(page);
  await expect.poll(async () => (await savedEdit(page))?.photo, { timeout: 5000 }).toEqual({ type: 'image/jpeg', w: 2048, h: 1365 });
});

test('a video keeps only its settings, and its trim comes back when the same video is chosen again', async ({ page }) => {
  await open(page);
  await keepOn(page);
  await page.setInputFiles('#file', path.join(FIX, 'clip.webm'));
  await expect(page.locator('#media')).toContainText('clip.webm');
  await page.click('.sty[data-s=wave]');
  await tab(page, 'adjust');
  await page.locator('#vStart').fill('1');
  await expect.poll(async () => (await savedEdit(page))?.settings?.vStart, { timeout: 5000 }).toBe(1);
  expect(await savedEdit(page)).toMatchObject({ kind: 'video', name: 'clip.webm', photo: null });
  await page.reload();
  await expect(page.locator('#keptT')).toHaveText('Your saved settings are back. Choose the video again to continue.');
  await expect(page.locator('#media')).toBeEmpty();
  await expect(page.locator('#ex')).toBeHidden(); // no video yet, so nothing to save
  await expect(page.locator('.sty[data-s=wave]')).toHaveAttribute('aria-pressed', 'true');
  await page.setInputFiles('#file', path.join(FIX, 'clip.webm'));
  await expect(page.locator('#media')).toContainText('clip.webm');
  await expect(page.locator('#vidBtn')).toBeVisible();
  await expect(page.locator('#vStart')).toHaveValue('1');
  await expect(page.locator('#kept')).toBeHidden();
});

for (const how of ['the switch', 'Delete saved edit', 'Start over']) {
  test(`${how} deletes the saved edit`, async ({ page }) => {
    await open(page);
    await addPhoto(page);
    await keepOn(page);
    await expect.poll(async () => (await savedEdit(page))?.kind, { timeout: 5000 }).toBe('image');
    if (how === 'the switch') await page.locator('.sw:has(#keep)').click();
    else if (how === 'Delete saved edit') await page.click('#keepDel');
    else {
      await page.reload();
      await expect(page.locator('#kept')).toBeVisible();
      await page.click('#startOver');
    }
    await expect(page.locator('#toast')).toHaveText('Saved edit deleted.');
    await expect.poll(() => databases(page)).toEqual([]);
    if (how === 'Start over') {
      // The editor is empty again; the switch stays on for the next photo.
      await expect(page.locator('#media')).toBeEmpty();
      await expect(page.locator('#addPill')).toBeVisible();
      await expect(page.locator('#ex')).toBeHidden(); // and Save goes with the photo
      await expect(page.locator('#kept')).toBeHidden();
      await expect(page.locator('#keep')).toBeChecked();
    } else {
      // The switch is off; the edit on screen stays until the page is closed.
      await expect(page.locator('#keep')).not.toBeChecked();
      await expect(page.locator('#keepDel')).toBeHidden();
      await expect(page.locator('#media')).toHaveText('photo.jpg');
    }
    // Nothing is written again afterwards.
    await page.waitForTimeout(1500);
    expect(await databases(page)).toEqual([]);
  });
}

test('the layers come back with the edit; an edit kept before layers comes back with its flag sticker', async ({ page }) => {
  await open(page);
  await addPhoto(page);
  await keepOn(page);
  await tab(page, 'layers');
  await page.click('#addFlag');
  await page.click('#addText');
  await page.locator('#layTxt').fill('Newroz');
  await page.locator('#layTxt').blur();
  await expect.poll(async () => (await savedEdit(page))?.settings?.layers?.[1]?.text, { timeout: 5000 }).toBe('Newroz');
  await page.reload();
  await expect(page.locator('#lays .lay')).toHaveCount(2);
  await expect(page.locator('#lays .lay').first()).toHaveAttribute('aria-label', 'Text: Newroz');

  // The version before layers kept one `sticker` instead of `layers`. Rewrite the saved edit that way, from a page without the app.
  await page.goto('/icon-192.png');
  await page.waitForTimeout(500);
  await page.evaluate(async () => {
    /** @type {IDBDatabase} */
    const db = await new Promise((resolve, reject) => {
      const r = indexedDB.open('kf-edit');
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
    await new Promise((resolve, reject) => {
      const tx = db.transaction('edit', 'readwrite'),
        s = tx.objectStore('edit'),
        g = s.get('current');
      g.onsuccess = () => {
        const settings = { ...g.result.settings, sticker: { x: 0.4, y: 0.6, s: 0.3, r: 0, a: 60 } };
        delete settings.layers;
        s.put({ ...g.result, settings }, 'current');
      };
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  });
  await page.goto('/');
  await expect(page.locator('#lays .lay')).toHaveCount(1);
  await expect(page.locator('#lays .lay')).toHaveAttribute('aria-label', 'Flag sticker');
  await tab(page, 'layers');
  await page.locator('#lays .lay').click();
  await expect(page.locator('#stkA')).toHaveValue('60');
});

test('an edit not used for 30 days is deleted the next time the app opens, without being shown', async ({ page }) => {
  await open(page);
  await addPhoto(page);
  await keepOn(page);
  await expect.poll(async () => (await savedEdit(page))?.kind, { timeout: 5000 }).toBe('image');
  // Leave the app (it saves once more when hidden), then make the saved edit 31 days old from a page without the app.
  await page.goto('/icon-192.png');
  await page.waitForTimeout(500);
  await page.evaluate(async (age) => {
    /** @type {IDBDatabase} */
    const db = await new Promise((resolve, reject) => {
      const r = indexedDB.open('kf-edit');
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
    await new Promise((resolve, reject) => {
      const tx = db.transaction('edit', 'readwrite'),
        s = tx.objectStore('edit'),
        g = s.get('current');
      g.onsuccess = () => s.put({ ...g.result, at: Date.now() - age }, 'current');
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  }, 31 * DAY);
  await page.goto('/');
  await expect(page.locator('.sty')).toHaveCount(10);
  await expect.poll(() => databases(page)).toEqual([]);
  await expect(page.locator('#media')).toBeEmpty();
  await expect(page.locator('#kept')).toBeHidden();
  // The switch stays on; only the old edit is gone.
  await expect(page.locator('#keep')).toBeChecked();
});

test('when the browser refuses to store the edit, the switch turns off and says so', async ({ page }) => {
  await open(page, () => {
    IDBObjectStore.prototype.put = function () {
      throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
    };
  });
  await addPhoto(page);
  await keepOn(page);
  await expect(page.locator('#toast')).toHaveText("This browser didn't allow saving your edit, so Keep my edit is off.");
  await expect(page.locator('#keep')).not.toBeChecked();
  await expect.poll(() => databases(page)).toEqual([]);
  // The app keeps working with the photo on screen.
  await expect(page.locator('#media')).toHaveText('photo.jpg');
});

for (const lang of Object.keys(LANGS)) {
  test(`keep my edit has no serious accessibility problems in ${lang}: the question and the note`, async ({ page }) => {
    await open(page);
    await page.selectOption('#lang', lang);
    await addPhoto(page);
    await tab(page, 'adjust');
    await page.locator('.sw:has(#keep)').click();
    await expect(page.locator('#keepAsk')).toBeVisible();
    expect(await seriousProblems(page)).toEqual([]);
    await page.click('#keepYes');
    await expect.poll(async () => (await savedEdit(page))?.kind, { timeout: 5000 }).toBe('image');
    await page.reload();
    await expect(page.locator('#kept')).toBeVisible();
    expect(await seriousProblems(page)).toEqual([]);
  });
}
