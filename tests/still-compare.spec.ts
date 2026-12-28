import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

const origin = 'https://sparking.win';
const regions = { ko: 'kr', en: 'us', ja: 'jp' };
const path = (lang: string) => '/still/' + lang + '/compare/';
const png = { name: 'private-name.png', mimeType: 'image/png', buffer: readFileSync('still/assets/app-icon.png') };
const jpg = { name: 'private-name.jpg', mimeType: 'image/jpeg', buffer: readFileSync('still/assets/compare/en.jpg') };

async function projection(page: Page) {
  const [first, second] = await page.locator('.frame').evaluateAll(frames => frames.map(frame => {
    const box = frame.getBoundingClientRect();
    const child = frame.firstElementChild!;
    const img = child.getBoundingClientRect();
    const matrix = new DOMMatrixReadOnly(getComputedStyle(child).transform);
    // WebKit snaps painted translations to device pixels. Check paint separately
    // from the subpixel CSS map so a real drift between panes still fails.
    if (Math.abs(img.x - box.x - matrix.e) > 1 || Math.abs(img.y - box.y - matrix.f) > 1) {
      throw new Error('Painted photo differs from its transform by more than one pixel');
    }
    return [img.width / box.width, img.height / box.height, matrix.e / box.width, matrix.f / box.height];
  }));
  expect(first).toHaveLength(4);
  first!.forEach((v, i) => expect(second![i]).toBeCloseTo(v, 4));
  const [z, vertical, x, y] = first!;
  expect(z).toBeCloseTo(vertical!, 4);
  for (const t of [x!, y!]) {
    expect(t).toBeLessThanOrEqual(.0001);
    expect(t + z!).toBeGreaterThanOrEqual(.9999);
  }
  return { z: z!, x: x!, y: y! };
}

for (const [lang, country] of Object.entries(regions)) {
  test(lang + ' discoverable HTML, matched language links and a direct regional download', async ({ browser, request }) => {
    const page = await browser.newPage({ javaScriptEnabled: false });
    const target = path(lang);
    await page.goto('/still/' + lang + '/support/');
    await expect(page.locator('a[href="' + target + '"]')).toHaveText(/확대|Zoom|拡大/);
    await page.goto('/still/' + lang + '/');
    await page.locator('.hero .compare-link').click();
    await expect(page).toHaveURL(new RegExp(target + '$'));
    expect((await page.reload())!.status()).toBe(200);
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await expect(page).toHaveTitle(/두 장|two photos|2枚/);
    await expect(page.locator('.guide h2')).toContainText(/iPhone.*iPad/);
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('.guide li')).toHaveCount(3);
    await expect(page.locator('.guide li').nth(0)).toContainText(/비교|Compare|比較/);
    await expect(page.locator('.guide li').nth(1)).toContainText(/연결 아이콘|link icon|リンクアイコン/);
    await expect(page.locator('.guide li').nth(2)).toContainText(/하트|heart|ハート/);
    await expect(page.locator('.download')).toContainText(/무료|free|無料/);
    await expect(page.locator('.download')).toHaveAttribute('href', 'https://apps.apple.com/' + country + '/app/id6840361114');
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', origin + target);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', origin + target);
    await expect(page.locator('meta[name=viewport]')).toHaveAttribute('content', /width=device-width/);
    await expect(page.locator('meta[name=robots]')).toHaveCount(0);
    await expect(page.locator('script')).toHaveCount(1);
    await expect(page.locator('script')).toHaveAttribute('src', '/still/assets/compare.js?v=linked-1');
    await expect(page.locator('.frame img')).toHaveCount(2);
    await expect(page.locator('.tools')).toBeHidden();
    await expect(page.locator('#local')).toBeHidden();
    const asset = '/still/assets/compare/robin-' + lang + '.jpg';
    for (const meta of ['[property="og:image"]', '[name="twitter:image"]']) {
      await expect(page.locator('meta' + meta)).toHaveAttribute('content', origin + asset);
    }
    expect((await request.get(asset)).ok()).toBe(true);
    const sitemap = await (await request.get('/sitemap.xml')).text();
    const block = sitemap.split('<url>').find(entry => entry.includes('<loc>' + origin + target + '</loc>'))!;
    for (const alternate of [...Object.keys(regions), 'x-default']) {
      const href = path(alternate === 'x-default' ? 'en' : alternate);
      await expect(page.locator('link[hreflang="' + alternate + '"]')).toHaveAttribute('href', origin + href);
      expect(block).toContain('hreflang="' + alternate + '" href="' + origin + href + '"');
      if (alternate !== 'x-default') await expect(page.locator('nav [lang="' + alternate + '"]')).toHaveAttribute('href', href);
    }
    await page.close();
  });

  test(lang + ' unfiltered robin pair, no quiz in copy or metadata', async ({ page, request }) => {
    await page.goto(path(lang));
    expect.soft(await page.content()).not.toMatch(/sparks-lake|pacific-coast|호수|해안|절벽|산과|바위|landscapes?|rocky coast|mountain lake|海岸|山と湖|稜線|正解|정답|선명|흐림|초점|보정|sharper|focus challenge|check focus|blur|show answer|before and after|ピント|ぼかし|くっきり|答えを見る/i);
    expect.soft(await page.locator('#answer').count()).toBe(0);
    const sources = await page.locator('.frame img').evaluateAll(images => images.map(img => (img as HTMLImageElement).src));
    expect.soft(sources.map(src => new URL(src).pathname)).toEqual(['/still/assets/compare/robin-up.webp', '/still/assets/compare/robin-down.webp']);
    const photos = await Promise.all(sources.map(async src => (await request.get(src)).body()));
    expect.soft(photos[0]!.equals(photos[1]!)).toBe(false);
    await expect(page.locator('#sample')).toContainText(/고개를 든 순간|Head up or beak down|顔を上げた瞬間/);
    await expect(page.locator('#sample a')).toHaveAttribute('href', 'https://www.inaturalist.org/observations/337669716');
    await expect(page.locator('#sample a')).toHaveText('Timotej Velkov · CC0');
    for (const element of await page.locator('.pair, .pane, .frame, .frame img').all()) {
      expect.soft(await element.evaluate(el => getComputedStyle(el).filter)).toBe('none');
    }
    await expect(page.locator('#instructions')).toContainText(/드래그|drag|ドラッグ/);
    for (const key of ['title', 'description', 'image:alt']) {
      const value = await page.locator('meta[property="og:' + key + '"]').getAttribute('content');
      expect(value).toMatch(/확대|zoom|拡大/i);
      await expect(page.locator('meta[name="twitter:' + key + '"]')).toHaveAttribute('content', value!);
    }
  });

  test(lang + ' all card URLs show both robin poses', async ({ page, request }) => {
    const base = '/still/assets/compare/';
    // Decode the response bytes in a separate image document, outside the demo's network sandbox.
    await page.goto(base + lang + '.jpg');
    // Compare the actual JPEG pixels with the two cover crops in render-still-compare.cjs.
    // Sample away from the rounded corners and central link, allowing JPEG loss.
    const errors = await page.evaluate(async url => {
      const load = async (src: string) => createImageBitmap(await (await fetch(src)).blob());
      const card = await load(url);
      if (card.width !== 1200 || card.height !== 630) throw new Error('Invalid card size');
      const canvas = document.createElement('canvas');
      canvas.width = 480;
      canvas.height = 408;
      const ctx = canvas.getContext('2d')!;
      const pixels = () => ctx.getImageData(60, 30, 360, 348).data;
      return Promise.all(['up', 'down'].map(async (pose, i) => {
        const photo = await load('/still/assets/compare/robin-' + pose + '.webp');
        const w = photo.width * 408 / photo.height;
        ctx.drawImage(photo, (480 - w) * .41, 0, w, 408);
        const reference = pixels();
        ctx.drawImage(card, -112 - i * 496, -180);
        const rendered = pixels();
        let delta = 0;
        for (let j = 0; j < rendered.length; j++) delta += Math.abs(rendered[j]! - reference[j]!);
        return delta / rendered.length;
      }));
    }, base + lang + '.jpg');
    for (const error of errors) expect.soft(error).toBeLessThan(6);
    const current = await request.get(base + 'robin-' + lang + '.jpg');
    expect(current.ok()).toBe(true);
    for (const prefix of ['', 'linked-']) {
      const legacy = await request.get(base + prefix + lang + '.jpg');
      expect(legacy.ok()).toBe(true);
      expect((await current.body()).equals(await legacy.body())).toBe(true);
    }
  });

  test(lang + ' samples, touch, bounds, compact widths and reset', async ({ browser }) => {
    const page = await browser.newPage({ hasTouch: true, isMobile: true });
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
    await page.goto(path(lang));
    for (const [width, height] of [[320, 568], [360, 740], [375, 812], [390, 844], [768, 1024], [1024, 768], [1440, 900]] as const) {
      await page.setViewportSize({ width, height });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      await expect(page.locator('#in')).toBeInViewport();
      await expect(page.locator('.pane').last()).toBeInViewport();
      expect(await page.evaluate(() => Array.from(document.images).every(image => image.complete && image.naturalWidth > 0))).toBe(true);
      for (const photo of await page.locator('.frame img').evaluateAll(images => images.map(element => {
        const img = element as HTMLImageElement;
        const rect = img.getBoundingClientRect();
        const style = getComputedStyle(img);
        return { ratio: rect.width / rect.height, size: [img.naturalWidth, img.naturalHeight], fit: style.objectFit, position: style.objectPosition };
      }))) {
        expect(photo.ratio).toBeCloseTo(439 / 587, 3);
        expect(photo.size).toEqual([2048, 1536]);
        expect(photo.fit).toBe('cover');
        expect(photo.position).toBe('41% 50%');
      }
      await page.locator('.pane').last().tap();
      expect((await projection(page)).z).toBeCloseTo(3);
      await page.locator('#out').tap();
      expect((await projection(page)).z).toBeCloseTo(2);
      await page.locator('#reset').tap();
      await expect(page.locator('#out')).toBeDisabled();
      expect(await projection(page)).toEqual({ z: 1, x: 0, y: 0 });
    }
    await expect(page.locator('#sample')).toBeVisible();
    expect(errors).toEqual([]);
    await page.close();
  });

  test(lang + ' linked mouse and keyboard transforms stay inside both frame edges', async ({ page }) => {
    await page.goto(path(lang));
    const pane = page.locator('.pane').first();
    await pane.focus();
    await page.keyboard.press('+');
    const initial = await projection(page);
    expect(initial.x).toBeCloseTo(-.5);
    await page.keyboard.press('ArrowRight');
    expect((await projection(page)).x).toBeCloseTo(-.65);
    const box = (await pane.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x - box.width, box.y - box.height);
    await page.mouse.up();
    const edge = await projection(page);
    expect(edge.x).toBeCloseTo(-1);
    expect(edge.y).toBeCloseTo(-1);
    for (let i = 0; i < 6; i++) await page.keyboard.press('=');
    await expect(page.locator('#in')).toBeDisabled();
    expect((await projection(page)).z).toBeCloseTo(6);
    await page.keyboard.press('Home');
    expect(await projection(page)).toEqual({ z: 1, x: 0, y: 0 });
  });

  test(lang + ' two-finger pinch and one-finger pan move both views', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Multitouch input uses the Chromium protocol.');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(path(lang));
    const session = await page.context().newCDPSession(page);
    const rect = (await page.locator('.pane').first().boundingBox())!;
    const point = (dx: number, id: number) => ({ x: rect.x + rect.width / 2 + dx, y: rect.y + rect.height / 2, id });
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point(-30, 1), point(30, 2)] });
    await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [point(-75, 1), point(75, 2)] });
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    const pinch = await projection(page);
    expect(pinch.z).toBeCloseTo(2.5, 1);
    expect(pinch.x).toBeCloseTo(-.75, 1);
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point(0, 1)] });
    await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [point(80, 1)] });
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    expect((await projection(page)).x).toBeGreaterThan(pinch.x);
  });

  test(lang + ' local pair, no network or storage, explicit canonical share and memory cleanup', async ({ page, context }) => {
    const calls: unknown[] = [];
    await page.exposeFunction('mockShare', (args: unknown) => calls.push(args));
    await page.addInitScript(() => Object.defineProperty(navigator, 'share', { value: Reflect.get(window, 'mockShare') }));
    const requests: string[] = [];
    page.on('request', request => requests.push(request.url()));
    await page.goto(path(lang) + '?source=discard#discard');
    expect(requests.every(url => url.startsWith('http://127.0.0.1:8080/still/'))).toBe(true);
    await expect(page.locator('meta[http-equiv]')).toHaveAttribute('content', /connect-src 'none'/);
    requests.length = 0;
    await page.locator('#local summary').click();
    const chooser = page.waitForEvent('filechooser');
    await page.locator('#choose').click();
    await (await chooser).setFiles([jpg, png]);
    await expect(page.locator('canvas')).toHaveCount(2);
    await expect(page.locator('#sample')).toBeHidden();
    await expect(page.locator('input')).toHaveValue('');
    expect(await page.content()).not.toContain('private-name');
    const canvases = await page.locator('canvas').elementHandles();
    await page.locator('#in').click();
    expect((await projection(page)).x).toBeCloseTo(-.5);
    await page.locator('.pane').last().press('ArrowRight');
    expect((await projection(page)).x).toBeCloseTo(-.65);
    expect(calls).toEqual([]);
    await page.locator('#share').click();
    await expect.poll(() => calls).toEqual([{ url: origin + path(lang) }]);
    await page.locator('#reset').click();
    await expect(page.locator('.frame img')).toHaveCount(2);
    for (const canvas of canvases) {
      expect(await canvas.evaluate(el => [(el as HTMLCanvasElement).width, (el as HTMLCanvasElement).height, el.isConnected])).toEqual([0, 0, false]);
    }
    expect(requests).toEqual([]);
    expect(await context.cookies()).toEqual([]);
    expect(await page.evaluate(() => [localStorage.length, sessionStorage.length])).toEqual([0, 0]);
  });
}

test('copy fallback never uses incoming query strings or the fragment', async ({ page }) => {
  const copied: string[] = [];
  await page.exposeFunction('copyPublicUrl', (url: string) => copied.push(url));
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { value: undefined });
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: Reflect.get(window, 'copyPublicUrl') } });
  });
  await page.goto(path('ko') + '?test=discard#discard');
  expect(copied).toEqual([]);
  await page.locator('#share').click();
  await expect.poll(() => copied).toEqual([origin + path('ko')]);
  await expect(page.locator('#feedback')).not.toBeEmpty();
});

test('selection count, file type, byte/pixel limits and decoder failures leave the sample intact', async ({ page }) => {
  await page.goto(path('en'));
  const input = page.locator('input');
  const giant = Buffer.from(png.buffer);
  giant.writeUInt32BE(6000, 16);
  giant.writeUInt32BE(6000, 20);
  for (const files of [
    [png], [png, png, jpg], [{ ...png, mimeType: 'image/heic' }, jpg],
    [{ ...png, buffer: giant }, jpg], [{ ...png, buffer: Buffer.alloc(12 * 1024 * 1024 + 1) }, jpg],
    [jpg, { ...png, buffer: png.buffer.subarray(0, 26) }], [png, { ...jpg, buffer: Buffer.of(255, 216, 255) }],
  ]) {
    await input.setInputFiles(files);
    await expect(page.locator('#message')).toContainText('Couldn’t open');
    await expect(page.locator('canvas')).toHaveCount(0);
    await expect(page.locator('.frame img')).toHaveCount(2);
  }
  await input.setInputFiles([jpg, png]);
  await expect(page.locator('canvas')).toHaveCount(2);
  await input.dispatchEvent('cancel');
  await expect(page.locator('canvas')).toHaveCount(2);
  await input.setInputFiles([]);
  await expect(page.locator('canvas')).toHaveCount(0);
});

for (const action of ['reset', 'replace', 'cancel', 'pagehide']) {
  test('late second decode cannot republish after ' + action, async ({ page }) => {
    await page.addInitScript(() => {
      const decode = window.createImageBitmap.bind(window);
      const counters = { opened: 0, closed: 0, resume: () => {} };
      Reflect.set(window, 'counters', counters);
      Object.defineProperty(window, 'createImageBitmap', { value: async (file: File) => {
        const image = await decode(file);
        const close = image.close.bind(image);
        image.close = () => { counters.closed++; close(); };
        if (++counters.opened === 2) await new Promise<void>(resolve => { counters.resume = resolve; });
        return image;
      } });
    });
    await page.goto(path('en'));
    const input = page.locator('input');
    await input.setInputFiles([png, jpg]);
    await expect.poll(() => page.evaluate(() => Reflect.get(window, 'counters').opened)).toBe(2);
    if (action === 'replace') {
      await input.setInputFiles([png, png]);
      await input.setInputFiles([jpg, jpg]);
    } else if (action === 'cancel') await input.dispatchEvent('cancel');
    else if (action === 'pagehide') await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide')));
    else await page.locator('#reset').click();
    await expect(page.locator('canvas')).toHaveCount(0);
    await page.evaluate(() => Reflect.get(window, 'counters').resume());
    await expect.poll(() => page.evaluate(() => Reflect.get(window, 'counters').closed)).toBe(action === 'replace' ? 4 : 2);
    if (action === 'replace') {
      await expect(page.locator('canvas')).toHaveCount(2);
      expect(await page.locator('canvas').evaluateAll(els => els.map(el => (el as HTMLCanvasElement).width))).toEqual([1200, 1200]);
    } else {
      await expect(page.locator('canvas')).toHaveCount(0);
      await expect(page.locator('.frame img')).toHaveCount(2);
    }
  });
}
