import { expect, test } from '@playwright/test';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const locales = ['ko', 'en', 'ja'] as const;
const privacyLocales = ['ko', 'en', 'ja', 'fr', 'de', 'es', 'it'] as const;
const origin = 'https://sparking.win';
const docs = ['support', 'privacy', 'terms'] as const;
const contact = 'mailto:alarmcrew.support@gmail.com';
const prohibited = /apps\.apple\.com|itunes\.apple\.com|testflight\.apple\.com|apple-itunes-app|installUrl|downloadUrl|href="tel:|\{\{[^}]+\}\}|0\.3\.0\s*\(\d+\)|9268597|b946557|015c6193|167702a|75b981f|f1952a2|b24b2b0|9521989|77a1bcc|a9fe0dc|432fba23|432fba2|8c55ecd|dc4096b|c640e4c|63d9fdd|c13eebd|0a462b3|368d60b|7ccc6ce|bd469de|0dd78a3|21e11877|21e1187|75ffaca|458e07c|d19bbae0|d19bbae|6840361114/i;
const removedPencilKit = /PencilKit|그리기|마크업|drawing|markup|描画|マークアップ/i;
const misleadingSampleLibrary = /샘플\s*보관함|기본\s*샘플|내장\s*샘플|샘플\s*12장|보관함\s*소스|12\s*bundled\s*samples?|12-photo\s*Sample\s*Library|Sample\s*Library|12\s*samples\s*included|Library\s*Source|サンプルライブラリ|12枚の内蔵サンプル|内蔵サンプル|サンプル12枚|ライブラリソース/i;
const legacyKoreanOnlyAppUi = /한국어\s*단일|한국어\s+iPhone|한국어\s+사진\s+갤러리|한국어\s+iOS|앱\s*UI는\s*한국어를\s*지원|Korean-language|Korean\s+only|app\s+UI\s+is\s+in\s+Korean|韓国語UI(?:の|写真ギャラリー)|アプリUIは韓国語/i;
const legacyCompactHeight = /컴팩트\s*세로\s*화면|compact\s+(?:vertical\s+)?height|hauteur\s+compacte|kompakter\s+vertikaler\s+Höhe|altura\s+vertical\s+compacta|altezza\s+verticale\s+compatta|コンパクト表示/i;
const fixedSixColumnGrid = /6열|6-column|6列/i;
const conflictingNoAdsClaims = /광고\s*없음|광고·분석·외부\s*SDK\s*없음|광고·분석·서버·외부\s*SDK\s*없음|광고\s*SDK[^.]*포함되어\s*있지\s*않|외부\s*SDK\s*없음|외부\s*SDK가\s*없|외부\s*SDK를\s*두지\s*않|데이터\s*수집\s*안\s*함|no\s+ads|no\s+advertising|ad-free|no\s+external\s+(?:third-party\s+)?SDKs|no\s+in-app\s+SDKs|広告なし|広告・分析・サーバー・外部SDKなし|アプリ内SDK不使用|外部SDKを含まず|外部SDKはなく|sans\s+publicité|aucune\s+publicité|aucun\s+SDK\s+externe|keine\s+Werbung|keine\s+externen\s+SDKs|sin\s+anuncios|sin\s+publicidad|sin\s+SDK\s+externos|senza\s+pubblicità|nessuna\s+pubblicità|nessun\s+SDK\s+esterno/i;
const blanketNoTrackingClaims = /추적하지\s*않|추적을\s*하지\s*않|추적\s*안\s*함|교차\s*앱\s*추적|no\s+(?:user\s+)?tracking|does\s+not\s+track|not\s+track\s+users|performs\s+no\s+(?:user\s+)?tracking|追跡しません|追跡を行いません|クロスアプリ追跡|aucun\s+suivi|ne\s+suit\s+pas|kein\s+Tracking|verfolgt\s+nicht|sin\s+rastreo|no\s+rastrea|nessun\s+tracciamento|non\s+traccia/i;
const adSettingsLabels: Record<(typeof privacyLocales)[number], { privacy: string; report: string; limitedVerticalSpace: string; limitedAdsLocalId: string; invalidTraffic: string }> = {
  ko: { privacy: '광고 개인정보 설정', report: '광고 신고', limitedVerticalSpace: '세로 공간이 좁은 화면', limitedAdsLocalId: '로컬 식별자를 필요로 하는 광고 기능', invalidTraffic: '부정 트래픽 보호' },
  en: { privacy: 'Ad privacy options', report: 'Report an ad', limitedVerticalSpace: 'screens with limited vertical space', limitedAdsLocalId: 'local identifiers', invalidTraffic: 'invalid traffic protection' },
  ja: { privacy: '広告のプライバシー設定', report: '広告を報告', limitedVerticalSpace: '縦方向のスペースが狭い画面', limitedAdsLocalId: 'ローカル識別子を必要とする広告機能', invalidTraffic: '不正トラフィック保護' },
  fr: { privacy: 'Confidentialité des annonces', report: 'Signaler une annonce', limitedVerticalSpace: 'écrans disposant d’un espace vertical réduit', limitedAdsLocalId: 'identifiants locaux', invalidTraffic: 'protection contre le trafic incorrect' },
  de: { privacy: 'Datenschutz für Werbung', report: 'Anzeige melden', limitedVerticalSpace: 'Bildschirmen mit wenig vertikalem Platz', limitedAdsLocalId: 'lokale Kennungen', invalidTraffic: 'Schutz vor ungültigem Traffic' },
  es: { privacy: 'Privacidad de los anuncios', report: 'Denunciar un anuncio', limitedVerticalSpace: 'pantallas con poco espacio vertical', limitedAdsLocalId: 'identificadores locales', invalidTraffic: 'protección frente a tráfico no válido' },
  it: { privacy: 'Privacy degli annunci', report: 'Segnala un annuncio', limitedVerticalSpace: 'schermi con poco spazio verticale', limitedAdsLocalId: 'identificativi locali', invalidTraffic: 'protezione dal traffico non valido' },
};
const localeFeatureChecks: Record<(typeof locales)[number], { landing: RegExp[]; support: RegExp[]; privacy: RegExp[] }> = {
  ko: {
    landing: [/달력 월 좌우 드래그/, /빈 앨범 보기/, /파일 선택기/, /7개 언어/, /세로 공간이 좁은 화면/, /제한 광고\(LTD\)/, /부정 트래픽 보호/],
    support: [/달력 월 좌우 드래그/, /빈 앨범 보기/, /파일에서 사진 열기/, /128 MB/, /7개 언어/, /세로 공간이 좁은 화면/, /Limited Ads, LTD/, /canRequestAds/, /부정 트래픽 보호/],
    privacy: [/파일 선택기/, /NSFileCoordinator/, /128 MB/, /카메라 롤 저장 제외/, /7개 언어/, /세로 공간이 좁은 화면/, /Limited Ads, LTD/, /canRequestAds/, /부정 트래픽 보호/],
  },
  en: {
    landing: [/Horizontal Calendar month drag/, /Empty albums view option/, /file picker/i, /7 (?:app UI )?languages/i, /screens with limited vertical space/, /Limited Ads \(LTD\)/, /invalid traffic protection/i],
    support: [/Horizontal Calendar month drag/, /Show Empty Albums/, /Open Photo from Files/, /128 MB/, /7 app UI languages/i, /screens with limited vertical space/, /Limited Ads \(LTD\)/, /canRequestAds/, /invalid traffic protection/i],
    privacy: [/file picker/i, /NSFileCoordinator/, /128 MB/, /Save to Camera Roll excluded/, /7 languages/i, /screens with limited vertical space/, /Limited Ads \(LTD\)/, /canRequestAds/, /invalid traffic protection/i],
  },
  ja: {
    landing: [/カレンダーの月左右ドラッグ/, /空のアルバム表示オプション/, /ファイルピッカー/, /7言語/, /縦方向のスペースが狭い画面/, /制限付き広告（LTD）/, /不正トラフィック保護/],
    support: [/カレンダーの月左右ドラッグ/, /空のアルバムを表示/, /ファイルピッカー/, /128 MB/, /7言語/, /縦方向のスペースが狭い画面/, /Limited Ads、LTD/, /canRequestAds/, /不正トラフィック保護/],
    privacy: [/ファイルピッカー/, /NSFileCoordinator/, /128 MB/, /カメラロール保存を除外/, /7言語/, /縦方向のスペースが狭い画面/, /Limited Ads、LTD/, /canRequestAds/, /不正トラフィック保護/],
  },
};
const supportingScreenshots = [
  '/still/assets/screenshots/iphone-04-calendar.webp',
  '/still/assets/screenshots/iphone-03-albums.webp',
  '/still/assets/screenshots/iphone-02-viewer.webp',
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
  expect(cover).not.toMatch(misleadingSampleLibrary);
  expect(cover).not.toMatch(legacyKoreanOnlyAppUi);
  expect(cover).not.toMatch(legacyCompactHeight);
  expect(cover).not.toMatch(fixedSixColumnGrid);
  expect(cover).not.toMatch(conflictingNoAdsClaims);
  expect(cover).not.toMatch(blanketNoTrackingClaims);
  expect(cover).toContain('7 languages');
  expect(cover).toContain('screens with limited vertical space');
  expect(cover).toContain('Limited Ads (LTD)');
  expect(cover).toContain('invalid traffic protection');
  for (const locale of locales) {
    expect(cover).toContain('href="/still/' + locale + '/"');
    for (const suffix of ['', ...docs.map(doc => doc + '/')]) {
      expect(sitemap).toContain('<loc>' + origin + '/still/' + locale + '/' + suffix + '</loc>');
    }
  }
  for (const locale of privacyLocales) {
    expect(sitemap).toContain('<loc>' + origin + '/still/' + locale + '/privacy/</loc>');
  }
  const stillSection = summary.slice(summary.indexOf('## STILL'), summary.indexOf('## Product guides'));
  expect(stillSection).toMatch(/STILL 0\.3\.0[\s\S]*release preparation/);
  expect(stillSection).toMatch(/horizontal drag month paging/i);
  expect(stillSection).toMatch(/Show Empty Albums/i);
  expect(stillSection).toMatch(/system file picker/i);
  expect(stillSection).toMatch(/7-language/);
  expect(stillSection).toContain('screens with limited vertical space');
  expect(stillSection).toContain('Google Mobile Ads SDK 13.13.0');
  expect(stillSection).toContain('UMP) SDK 3.1.0');
  expect(stillSection).toContain('Limited Ads (LTD)');
  expect(stillSection).toContain('canRequestAds');
  expect(stillSection).toContain('invalid traffic protection');
  expect(stillSection).toContain('tracking-capable');
  expect(stillSection).toContain('US state privacy options / opt-out');
  for (const locale of privacyLocales) {
    expect(stillSection).toContain(origin + '/still/' + locale + '/privacy/');
  }
  expect(stillSection).not.toMatch(prohibited);
  expect(stillSection).not.toMatch(removedPencilKit);
  expect(stillSection).not.toMatch(misleadingSampleLibrary);
  expect(stillSection).not.toMatch(legacyKoreanOnlyAppUi);
  expect(stillSection).not.toMatch(legacyCompactHeight);
  expect(stillSection).not.toMatch(fixedSixColumnGrid);
  expect(stillSection).not.toMatch(conflictingNoAdsClaims);
  expect(stillSection).not.toMatch(blanketNoTrackingClaims);
  const hub = await (await request.get('/')).text();
  expect(hub).not.toMatch(legacyKoreanOnlyAppUi);
  expect(hub).toContain('7-language iPhone and iPad app preparing for iOS.');
  const graph = JSON.parse(hub.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1]!)['@graph'];
  const app = graph.find((node: { '@type': string }) => node['@type'] === 'ItemList').itemListElement
    .find((entry: { item: { name: string } }) => entry.item.name === 'STILL');
  expect(app.item.url).toBe(origin + '/still/');
  expect(app.item.inLanguage).toEqual(['ko', 'en', 'ja', 'fr', 'de', 'es', 'it']);
  for (const property of ['offers', 'installUrl', 'downloadUrl', 'aggregateRating']) {
    expect(app.item).not.toHaveProperty(property);
  }
});

for (const locale of locales) {
  test.describe(locale + ' STILL edition', () => {
    test.use({ javaScriptEnabled: false });

    test('content, localized photo workflow, sample photos, and localized legal pages work without JavaScript', async ({ page, request }) => {
      const base = '/still/' + locale + '/';
      await page.goto(base);
      await expect(page.locator('html')).toHaveAttribute('lang', locale);
      await expect(page.locator('.langs a[aria-current="page"]')).toHaveAttribute('href', base);
      await expect(page.locator('#release-title')).toContainText(/준비|Preparing|準備/);
      const landingHtml = await page.content();
      expect(landingHtml).not.toMatch(prohibited);
      expect(landingHtml).not.toMatch(removedPencilKit);
      expect(landingHtml).not.toMatch(misleadingSampleLibrary);
      expect(landingHtml).not.toMatch(legacyKoreanOnlyAppUi);
      expect(landingHtml).not.toMatch(legacyCompactHeight);
      expect(landingHtml).not.toMatch(fixedSixColumnGrid);
      expect(landingHtml).not.toMatch(conflictingNoAdsClaims);
      expect(landingHtml).not.toMatch(blanketNoTrackingClaims);
      expect(landingHtml).toContain(adSettingsLabels[locale].privacy);
      expect(landingHtml).toContain(adSettingsLabels[locale].report);
      for (const pattern of localeFeatureChecks[locale].landing) {
        expect(landingHtml, `${locale} landing feature ${pattern}`).toMatch(pattern);
      }

      // Verify STILL app icon metadata and loaded navigation emblem
      await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', '/still/assets/app-icon.png');
      await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute('href', '/still/assets/app-icon.png');
      await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', origin + '/still/assets/app-icon.png');
      expect((await request.get('/still/assets/app-icon.png')).ok()).toBe(true);
      const brandIcon = page.locator('.brand img');
      await expect(brandIcon).toHaveAttribute('src', '/still/assets/app-icon-128.webp');
      expect((await request.get('/still/assets/app-icon-128.webp')).ok()).toBe(true);
      await expect.poll(() => brandIcon.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);

      // The same localized photo moves through search, the viewer, and the card share sheet.
      const screenImgs = page.locator('.hero-stage img, .screens-quad img, .export-shot img');
      await expect(screenImgs).toHaveCount(8);
      const renderedSrcs: string[] = [];
      for (const pic of await screenImgs.all()) {
        const url = (await pic.getAttribute('src'))!;
        renderedSrcs.push(url);
        expect((await request.get(url)).ok()).toBe(true);
        await pic.scrollIntoViewIfNeeded();
        await expect.poll(() => pic.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
      }
      expect(renderedSrcs).toEqual([
        ...['01-search', '02-viewer', '03-card'].map(name => `/still/assets/screenshots/${locale}/${name}.webp`),
        ...supportingScreenshots,
      ]);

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
        await expect(page.locator('.document-body a[href="' + contact + '"]').first()).toBeVisible();
        const docHtml = await page.content();
        expect(docHtml).not.toMatch(prohibited);
        expect(docHtml).not.toMatch(removedPencilKit);
        expect(docHtml).not.toMatch(misleadingSampleLibrary);
        expect(docHtml).not.toMatch(legacyKoreanOnlyAppUi);
        expect(docHtml).not.toMatch(legacyCompactHeight);
        expect(docHtml).not.toMatch(fixedSixColumnGrid);
        expect(docHtml).not.toMatch(conflictingNoAdsClaims);
        expect(docHtml).not.toMatch(blanketNoTrackingClaims);
        if (kind === 'terms') {
          expect(docHtml).toMatch(/7개 언어|7 languages|7言語/);
        }
        if (kind === 'support') {
          for (const pattern of localeFeatureChecks[locale].support) {
            expect(docHtml, `${locale} support feature ${pattern}`).toMatch(pattern);
          }
          expect(docHtml).toContain(adSettingsLabels[locale].privacy);
          expect(docHtml).toContain(adSettingsLabels[locale].report);
          expect(docHtml).toMatch(/opt-out/i);
          expect(docHtml).toContain('US state privacy regulations');
        }
        if (kind === 'privacy') {
          const body = page.locator('.document-body');
          await expect(body).toContainText('Byunghak Ko');
          await expect(body).toContainText('0.3.0');
          await expect(body).toContainText('PhotoKit');
          await expect(body).toContainText('Vision');
          await expect(body).toContainText('Foundation Models');
          await expect(body).toContainText('GPS');
          await expect(body).toContainText('Firebase Analytics');
          await expect(body).toContainText('Google AdMob');
          await expect(body).toContainText('13.13.0');
          await expect(body).toContainText('3.1.0');
          await expect(body).toContainText('UMP');
          for (const pattern of localeFeatureChecks[locale].privacy) {
            expect(docHtml, `${locale} privacy feature ${pattern}`).toMatch(pattern);
          }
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
          const controls = Array.from(document.querySelectorAll('.hero-actions a, .langs a, .footlinks a, .brand, .mode-tabs button'));
          const sequence = document.querySelector('.photo-sequence')!.getBoundingClientRect();
          const heroShell = document.querySelector('.hero')!.getBoundingClientRect();
          return {
            overflow: document.documentElement.scrollWidth - window.innerWidth,
            sequenceOverhang: Math.round(sequence.right - heroShell.right),
            wraps: controls.filter(el => el.scrollWidth > el.clientWidth + 1).map(el => el.textContent),
          };
        });
        expect(metrics.overflow, `${locale} ${width}px overflow`).toBe(0);
        expect(metrics.sequenceOverhang, `${locale} ${width}px photo sequence right edge`).toBeLessThanOrEqual(1);
        expect(metrics.wraps, `${locale} ${width}px wraps`).toEqual([]);
      }
      // Verify desktop hero (1280x800) keeps headline, lead, actions, and real screens visible above the fold
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto('/still/' + locale + '/');
      const aboveFold = await page.evaluate(() => {
        const h1 = document.querySelector('h1')!.getBoundingClientRect();
        const lead = document.querySelector('.lead')!.getBoundingClientRect();
        const actions = document.querySelector('.hero-actions')!.getBoundingClientRect();
        const stage = document.querySelector('.hero-stage')!.getBoundingClientRect();
        return { h1Bottom: h1.bottom, leadBottom: lead.bottom, actionsBottom: actions.bottom, stageBottom: stage.bottom };
      });
      expect(aboveFold.h1Bottom, `${locale} 1280x800 h1`).toBeLessThanOrEqual(800);
      expect(aboveFold.leadBottom, `${locale} 1280x800 lead`).toBeLessThanOrEqual(800);
      expect(aboveFold.actionsBottom, `${locale} 1280x800 actions`).toBeLessThanOrEqual(800);
      expect(aboveFold.stageBottom, `${locale} 1280x800 hero screens`).toBeLessThanOrEqual(800);

      // Verify .screens-quad aligns all 4 screen frames to equal desktop height
      const quadHeights = await page.locator('.screens-quad .screen-frame').evaluateAll(
        frames => frames.map(el => Math.round(el.getBoundingClientRect().height)),
      );
      expect(quadHeights, `${locale} 1280px screens-quad count`).toHaveLength(4);
      expect(Math.max(...quadHeights) - Math.min(...quadHeights), `${locale} 1280px screens-quad height spread`).toBeLessThanOrEqual(3);
    });
  });
}

test.describe('STILL 7-language privacy policy candidate (0dd78a3 evidence)', () => {
  test.use({ javaScriptEnabled: false });

  test('all 7 privacy policy pages return 200 with valid lang, hreflang, links, AdMob/UMP/US opt-out/manifest facts, exact settings labels, and zero overflow', async ({ page, request }) => {
    for (const locale of privacyLocales) {
      const path = `/still/${locale}/privacy/`;
      const response = await page.goto(path);
      expect(response?.status(), path).toBe(200);
      await expect(page.locator('html')).toHaveAttribute('lang', locale);
      await expect(page.locator('.document-body')).toHaveAttribute('lang', locale);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${origin}${path}`);

      for (const altLocale of privacyLocales) {
        await expect(page.locator(`link[rel="alternate"][hreflang="${altLocale}"]`)).toHaveAttribute(
          'href',
          `${origin}/still/${altLocale}/privacy/`,
        );
      }
      await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveAttribute(
        'href',
        `${origin}/still/en/privacy/`,
      );

      await expect(page.locator('.language-links a')).toHaveCount(privacyLocales.length);
      await expect(page.locator('.language-links a[aria-current="page"]')).toHaveAttribute('href', path);

      const expectedSupport = locale === 'ko' || locale === 'ja' ? `/still/${locale}/support/` : '/still/en/support/';
      const expectedTerms = locale === 'ko' || locale === 'ja' ? `/still/${locale}/terms/` : '/still/en/terms/';
      const expectedLanding = locale === 'ko' || locale === 'ja' ? `/still/${locale}/` : '/still/en/';
      await expect(page.locator('.document-nav a').first()).toHaveAttribute('href', expectedSupport);
      await expect(page.locator('.document-nav a').nth(2)).toHaveAttribute('href', expectedTerms);
      await expect(page.locator('.product-link')).toHaveAttribute('href', expectedLanding);
      for (const target of [expectedSupport, expectedTerms, expectedLanding]) {
        expect((await request.get(target)).status(), `${path} -> ${target}`).toBe(200);
      }

      const body = page.locator('.document-body');
      await expect(body.locator(`a[href="${contact}"]`)).toHaveCount(2);
      await expect(body.locator('a[href="https://policies.google.com/privacy"]')).toBeVisible();
      await expect(body.locator('a[href="https://developers.google.com/admob/ios/privacy/data-disclosure"]')).toBeVisible();
      await expect(body.locator('a[href="https://developers.google.com/admob/ios/privacy/ad-serving-modes"]')).toBeVisible();
      await expect(body.locator('a[href="https://developers.google.com/admob/ios/global-settings#consent-for-cookies-settings"]')).toBeVisible();
      await expect(body.locator(`a[href="https://support.google.com/admob/answer/7676680?hl=${locale}"]`)).toBeVisible();
      for (const token of [
        'Byunghak Ko', '0.3.0', 'PhotoKit', 'NSFileCoordinator', '128 MB',
        'Vision', 'Foundation Models', 'GPS', 'Firebase Analytics',
        'Google AdMob', '13.13.0', '3.1.0', 'UMP',
        'Limited Ads', 'LTD', 'canRequestAds', 'invalid traffic protection',
        'Device ID', 'tracking-capable', 'IDFA', 'IDFV',
        'US state privacy regulations', 'en-US', 'es-419',
        adSettingsLabels[locale].privacy, adSettingsLabels[locale].report,
        adSettingsLabels[locale].limitedVerticalSpace,
        adSettingsLabels[locale].limitedAdsLocalId,
        adSettingsLabels[locale].invalidTraffic,
      ]) {
        await expect(body, `${path} missing ${token}`).toContainText(token);
      }
      await expect(body, `${path} missing publisher first-party ID`).toContainText(/publisher first-party id/i);
      await expect(body, `${path} missing opt-out`).toContainText(/opt-out/i);

      const html = await page.content();
      expect(html, path).not.toMatch(prohibited);
      expect(html, path).not.toMatch(removedPencilKit);
      expect(html, path).not.toMatch(misleadingSampleLibrary);
      expect(html, path).not.toMatch(legacyKoreanOnlyAppUi);
      expect(html, path).not.toMatch(legacyCompactHeight);
      expect(html, path).not.toMatch(fixedSixColumnGrid);
      expect(html, path).not.toMatch(conflictingNoAdsClaims);
      expect(html, path).not.toMatch(blanketNoTrackingClaims);

      for (const width of [375, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(overflow, `${path} at ${width}px overflow`).toBe(0);
      }
    }
  });
});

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
    appSourceCommit: string;
    appIconApproval: { sourceSha256: string; ownerApproval: { item: string; responseId: string } };
    sources: Record<string, { sha256: string; source_sha256?: string }>;
  };
  expect(provenance.sourceCommit).toBe('167702a');
  expect(provenance.appSourceCommit).toBe('432fba235a0c35fa195dbe970796ca50dec8b57f');
  expect(Object.keys(provenance.sources)).toContain('screenshots/iphone-04-calendar.webp');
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
