import { expect, test } from '@playwright/test';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const locales = ['ko', 'en', 'ja'] as const;
const origin = 'https://sparking.win';
const docs = ['support', 'privacy', 'terms'] as const;
const contact = 'mailto:alarmcrew.support@gmail.com';
const prohibited = /apps\.apple\.com|itunes\.apple\.com|testflight\.apple\.com|apple-itunes-app|installUrl|downloadUrl|href="tel:|\{\{[^}]+\}\}|9268597|b946557|015c6193|167702a|75b981f|f1952a2|b24b2b0/i;
const removedPencilKit = /PencilKit|그리기|마크업|drawing|markup|描画|マークアップ/i;
const expectedScreenshots = [
  '/still/assets/screenshots/ipad-02-viewer.webp',
  '/still/assets/screenshots/iphone-01-photos.webp',
  '/still/assets/screenshots/iphone-02-viewer.webp',
  '/still/assets/screenshots/iphone-03-albums.webp',
  '/still/assets/screenshots/ipad-01-photos.webp',
  '/still/assets/screenshots/ipad-03-card.webp',
];
const expectedEditAssets = [
  '/still/assets/edit/ipad-tone-curve.webp',
  '/still/assets/edit/iphone-hsl.webp',
  '/still/assets/edit/iphone-partial-exposure.webp',
  '/still/assets/edit/before-original.webp',
  '/still/assets/edit/after-copy.webp',
];

test('the STILL language cover routes readers to their preferred locale', async ({ browser }) => {
  for (const [browserLocale, edition] of [['ko-KR', 'ko'], ['ja-JP', 'ja'], ['fr-FR', 'en']]) {
    const context = await browser.newContext({ locale: browserLocale! });
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:8080/still/');
    await expect(page).toHaveURL(new RegExp('/still/' + edition + '/$'));
    await expect(page.locator('html')).toHaveAttribute('lang', edition!);
    await context.close();
  }
});

test('STILL discovery metadata and Sparkish hub entry keep pre-release status accurate', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  const summary = await (await request.get('/llms.txt')).text();
  const cover = await (await request.get('/still/')).text();
  expect(cover).not.toMatch(prohibited);
  expect(cover).not.toMatch(removedPencilKit);
  for (const locale of locales) {
    expect(cover).toContain('href="/still/' + locale + '/"');
    for (const suffix of ['', ...docs.map(doc => doc + '/')]) {
      expect(sitemap).toContain('<loc>' + origin + '/still/' + locale + '/' + suffix + '</loc>');
    }
  }
  expect(summary).toMatch(/STILL 0\.3\.0[\s\S]*release preparation/);
  expect(summary).not.toMatch(removedPencilKit);
  const hub = await (await request.get('/')).text();
  const graph = JSON.parse(hub.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1]!)['@graph'];
  const app = graph.find((node: { '@type': string }) => node['@type'] === 'ItemList').itemListElement
    .find((entry: { item: { name: string } }) => entry.item.name === 'STILL');
  expect(app.item.url).toBe(origin + '/still/');
  for (const property of ['offers', 'installUrl', 'downloadUrl', 'aggregateRating']) {
    expect(app.item).not.toHaveProperty(property);
  }
});

for (const locale of locales) {
  test.describe(locale + ' STILL edition', () => {
    test.use({ javaScriptEnabled: false });

    test('content, 6 release screenshots, sample photos, and localized legal pages work without JavaScript', async ({ page, request }) => {
      const base = '/still/' + locale + '/';
      await page.goto(base);
      await expect(page.locator('html')).toHaveAttribute('lang', locale);
      await expect(page.locator('.langs a[aria-current="page"]')).toHaveAttribute('href', base);
      await expect(page.locator('#release-title')).toContainText(/준비|Preparing|準備/);
      const landingHtml = await page.content();
      expect(landingHtml).not.toMatch(prohibited);
      expect(landingHtml).not.toMatch(removedPencilKit);

      // Verify STILL app icon metadata and loaded navigation emblem
      await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', '/still/assets/app-icon.png');
      await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute('href', '/still/assets/app-icon.png');
      await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', origin + '/still/assets/app-icon.png');
      expect((await request.get('/still/assets/app-icon.png')).ok()).toBe(true);
      const brandIcon = page.locator('.brand img');
      await expect(brandIcon).toHaveAttribute('src', '/still/assets/app-icon-128.webp');
      expect((await request.get('/still/assets/app-icon-128.webp')).ok()).toBe(true);
      await expect.poll(() => brandIcon.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);

      // Verify all 6 official release screenshots are rendered and loaded
      const screenImgs = page.locator('.hero-stage img, .screens-trio img, .export-shot img');
      await expect(screenImgs).toHaveCount(6);
      const renderedSrcs: string[] = [];
      for (const pic of await screenImgs.all()) {
        const url = (await pic.getAttribute('src'))!;
        renderedSrcs.push(url);
        expect((await request.get(url)).ok()).toBe(true);
        await pic.scrollIntoViewIfNeeded();
        await expect.poll(() => pic.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
      }
      expect(renderedSrcs).toEqual(expectedScreenshots);

      // Verify all 5 verified precision-editing captures and before/after export proofs
      const editImgs = page.locator('.edit-studio img');
      await expect(editImgs).toHaveCount(5);
      const editSrcs: string[] = [];
      for (const pic of await editImgs.all()) {
        const url = (await pic.getAttribute('src'))!;
        editSrcs.push(url);
        expect((await request.get(url)).ok()).toBe(true);
        await pic.scrollIntoViewIfNeeded();
        await expect.poll(() => pic.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
      }
      expect(editSrcs).toEqual(expectedEditAssets);

      // Verify all 6 bundled sample photos in the EXIF contact sheet
      const sampleImages = page.locator('.contact-grid img');
      await expect(sampleImages).toHaveCount(6);
      for (const pic of await sampleImages.all()) {
        const url = (await pic.getAttribute('src'))!;
        expect(url).toMatch(/^\/still\/assets\/sample\/.+\.webp$/);
        expect((await request.get(url)).ok()).toBe(true);
        await pic.scrollIntoViewIfNeeded();
        await expect.poll(() => pic.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
      }

      for (const kind of docs) {
        await page.goto(base);
        await page.locator('footer a[href="' + base + kind + '/"]').click();
        await expect(page.locator('.document-body')).toBeVisible();
        await expect(page.locator('.document-body a[href="' + contact + '"]')).toBeVisible();
        const docHtml = await page.content();
        expect(docHtml).not.toMatch(prohibited);
        expect(docHtml).not.toMatch(removedPencilKit);
        if (kind === 'privacy') {
          const body = page.locator('.document-body');
          await expect(body).toContainText('Byunghak Ko');
          await expect(body).toContainText('0.3.0');
          await expect(body).toContainText('PhotoKit');
          await expect(body).toContainText('Vision');
          await expect(body).toContainText('Foundation Models');
          await expect(body).toContainText('GPS');
          await expect(body).toContainText('Firebase Analytics');
        }
        if (kind === 'terms') {
          await expect(page.locator('.document-body a.action')).toHaveAttribute(
            'href',
            'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/',
          );
        }
      }
    });

    test('layout fits mobile, tablet, and desktop with zero overflow and intact controls', async ({ page }) => {
      for (const width of [320, 375, 414, 768, 1280, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto('/still/' + locale + '/');
        await page.keyboard.press('Tab');
        await expect(page.locator('.skip')).toBeFocused();
        const metrics = await page.evaluate(() => {
          const controls = Array.from(document.querySelectorAll('.hero-actions a, .langs a, .footlinks a, .brand'));
          const pair = document.querySelector('.release-pair')!.getBoundingClientRect();
          const heroShell = document.querySelector('.hero')!.getBoundingClientRect();
          return {
            overflow: document.documentElement.scrollWidth - window.innerWidth,
            pairOverhang: Math.round(pair.right - heroShell.right),
            wraps: controls.filter(el => el.scrollWidth > el.clientWidth + 1).map(el => el.textContent),
          };
        });
        expect(metrics.overflow, `${locale} ${width}px overflow`).toBe(0);
        expect(metrics.pairOverhang, `${locale} ${width}px release-pair right edge`).toBeLessThanOrEqual(1);
        expect(metrics.wraps, `${locale} ${width}px wraps`).toEqual([]);
      }
    });
  });
}

test('interactive EXIF filter and share mode tabs respond to pointer and keyboard', async ({ page }) => {
  await page.goto('/still/ko/');
  await page.getByRole('button', { name: 'SONY ILCE-7M2' }).click();
  await expect(page.locator('[data-exif-status]')).toContainText('2 / 6');
  await expect(page.locator('[data-exif-card][data-muted="false"]')).toHaveCount(2);

  await page.getByRole('button', { name: '전체 보기' }).click();
  await expect(page.locator('[data-exif-status]')).toContainText('6 / 6');

  const photoCardTab = page.getByRole('tab', { name: '사진 카드' });
  await photoCardTab.focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: '원본 그대로' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('[data-export-stage]')).toHaveAttribute('data-mode', 'original');
});

test('STILL media files match recorded provenance hashes', () => {
  const provenance = JSON.parse(readFileSync('still/assets/provenance.json', 'utf8')) as {
    sourceCommit: string;
    appIconApproval: { sourceSha256: string; ownerApproval: { item: string; responseId: string } };
    sources: Record<string, { sha256: string; source_sha256?: string }>;
  };
  expect(provenance.sourceCommit).toBe('167702a');
  const iconPng = provenance.sources['app-icon.png']!;
  const iconWebp = provenance.sources['app-icon-128.webp']!;
  expect(iconPng.sha256).toBe(iconPng.source_sha256);
  expect(iconWebp.source_sha256).toBe(iconPng.sha256);
  expect(provenance.appIconApproval.sourceSha256).toBe(iconPng.sha256);
  expect(provenance.appIconApproval.ownerApproval.item).toBe('#126');
  expect(provenance.appIconApproval.ownerApproval.responseId).toBe('e1114');
  for (const [name, entry] of Object.entries(provenance.sources)) {
    const hash = createHash('sha256').update(readFileSync('still/assets/' + name)).digest('hex');
    expect(hash, name).toBe(entry.sha256);
  }
});
