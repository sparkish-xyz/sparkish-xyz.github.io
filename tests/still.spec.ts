import { expect, test } from '@playwright/test';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';

const locales = ['ko', 'en', 'ja'] as const;
const privacyLocales = ['ko', 'en', 'ja', 'fr', 'de', 'es', 'it'] as const;
const origin = 'https://sparking.win';
const docs = ['support', 'privacy', 'terms'] as const;
const staleRelease = /0\.4\.11|preview of the next update|preview the next update|다음 업데이트 미리보기|次回アップデートのプレビュー/i;
const icon = '/still/assets/app-icon.png?v=3fbb4c5f';
const emblem = '/still/assets/app-icon-128.webp?v=3fbb4c5f';
const favicon = '/still/assets/favicon-64.png';
const colors = ['deep-teal', 'cobalt-blue', 'sky-blue', 'forest-green', 'sage', 'butter-yellow', 'burgundy', 'lavender', 'dusty-rose'];
const releaseCopy = {
  ko: { map: /지도에서 핀/, note: /사진 두 장 나란히 비교해 보기/, features: [/차콜/, /오렌지/, /휴지통을 한 번/, /바로 지워지지 않고 삭제 후보/, /목록 아래에서/, /남길 사진을 뺀 뒤/, /한꺼번에 지울/, /설정에서/, /아홉 가지 앱 아이콘/] },
  en: { map: /pin on the map/, note: /Try comparing two photos side by side/, features: [/charcoal/, /orange/, /trash icon once/, /without deleting it/, /Review marked photos at the bottom of the list/, /unmark/, /delete the rest together/, /nine app icons in Settings/] },
  ja: { map: /地図のピン/, note: /写真を2枚並べて比較してみる/, features: [/チャコール/, /オレンジ/, /ゴミ箱を一度/, /すぐには消えず、削除候補/, /一覧の下で/, /残したい写真を外して/, /一度に削除/, /設定では/, /9種類のアプリアイコン/] },
};
const contact = 'mailto:alarmcrew.support@gmail.com';
const prohibited = /itunes\.apple\.com|testflight\.apple\.com|href="tel:|\{\{[^}]+\}\}|0\.3\.0\s*\(\d+\)|9268597|b946557|015c6193|167702a|75b981f|f1952a2|b24b2b0|9521989|77a1bcc|a9fe0dc|432fba23|432fba2|8c55ecd|dc4096b|c640e4c|63d9fdd|c13eebd|0a462b3|368d60b|7ccc6ce|bd469de|0dd78a3|21e11877|21e1187|75ffaca|458e07c|d19bbae0|d19bbae/i;
const unreleased = /출시 준비|출시를 준비|in preparation|preparing for|TestFlight|pre-release|公開準備|準備中/i;
const stores = {
  ko: 'https://apps.apple.com/kr/app/id6840361114',
  en: 'https://apps.apple.com/app/id6840361114',
  ja: 'https://apps.apple.com/jp/app/id6840361114',
};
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
    landing: [/촬영 기간/, /렌즈/, /초점거리/, /브러쉬/, /GPS/, /7개 언어/, /세로 공간이 좁은 화면/, /제한 광고\(LTD\)/, /부정 트래픽 보호/],
    support: [/달력 월 좌우 드래그/, /빈 앨범 보기/, /파일에서 사진 열기/, /128 MB/, /7개 언어/, /세로 공간이 좁은 화면/, /Limited Ads, LTD/, /canRequestAds/, /부정 트래픽 보호/],
    privacy: [/파일 선택기/, /NSFileCoordinator/, /128 MB/, /카메라 롤 저장 제외/, /7개 언어/, /세로 공간이 좁은 화면/, /Limited Ads, LTD/, /canRequestAds/, /부정 트래픽 보호/],
  },
  en: {
    landing: [/date range/i, /lens/i, /focal length/i, /brush/i, /GPS/, /7 (?:app UI )?languages/i, /screens with limited vertical space/, /Limited Ads \(LTD\)/, /invalid traffic protection/i],
    support: [/Horizontal Calendar month drag/, /Show Empty Albums/, /Open Photo from Files/, /128 MB/, /7 app UI languages/i, /screens with limited vertical space/, /Limited Ads \(LTD\)/, /canRequestAds/, /invalid traffic protection/i],
    privacy: [/file picker/i, /NSFileCoordinator/, /128 MB/, /Save to Camera Roll excluded/, /7 languages/i, /screens with limited vertical space/, /Limited Ads \(LTD\)/, /canRequestAds/, /invalid traffic protection/i],
  },
  ja: {
    landing: [/撮影期間/, /レンズ/, /焦点距離/, /ブラシ/, /GPS/, /7言語/, /縦方向のスペースが狭い画面/, /制限付き広告（LTD）/, /不正トラフィック保護/],
    support: [/カレンダーの月左右ドラッグ/, /空のアルバムを表示/, /ファイルピッカー/, /128 MB/, /7言語/, /縦方向のスペースが狭い画面/, /Limited Ads、LTD/, /canRequestAds/, /不正トラフィック保護/],
    privacy: [/ファイルピッカー/, /NSFileCoordinator/, /128 MB/, /カメラロール保存を除外/, /7言語/, /縦方向のスペースが狭い画面/, /Limited Ads、LTD/, /canRequestAds/, /不正トラフィック保護/],
  },
};

test('the STILL language cover routes readers to their preferred locale', async ({ browser }) => {
  for (const [browserLocale, edition] of [['ko-KR', 'ko'], ['ja-JP', 'ja'], ['en-US', 'en'], ['fr-FR', 'en'], ['de-DE', 'en'], ['es-ES', 'en'], ['it-IT', 'en']]) {
    const context = await browser.newContext({ locale: browserLocale! });
    const page = await context.newPage();
    await page.goto('/still/?ref=store#craft');
    await expect(page).toHaveURL(new RegExp('/still/' + edition + '/[?]ref=store#craft$'));
    await expect(page.locator('html')).toHaveAttribute('lang', edition!);
    await context.close();
  }
});

test('the STILL language chooser and store link work with scripting disabled', async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.goto('/still/');
  await expect(page.locator('.download')).toHaveAttribute('href', stores.en);
  for (const lang of locales) {
    await expect(page.locator('.langs [lang="' + lang + '"]')).toHaveAttribute('href', '/still/' + lang + '/');
  }
  await page.locator('.langs [lang="ja"]').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
  await page.close();
});

test('STILL discovery metadata and Sparkish hub entry match the public App Store listing', async ({ request }) => {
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
  expect(cover).not.toMatch(unreleased);
  expect(cover).toContain(stores.en);
  expect(cover).toContain('href="' + favicon + '"');
  expect(cover).toContain('href="' + icon + '"');
  expect(cover).not.toMatch(staleRelease);
  expect(cover).toContain(origin + '/still/assets/charcoal/en/library.jpg');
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
  expect(stillSection).not.toMatch(staleRelease);
  expect(stillSection).toContain('Tap a pin on the map');
  for (const lang of locales) expect(stillSection).toContain(origin + '/still/' + lang + '/compare/');
  expect(stillSection).toContain('nine app icons in Settings');
  expect(stillSection).toContain(stores.en);
  expect(stillSection).not.toMatch(unreleased);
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
  expect(hub).toContain('id="still-status">Available on iOS');
  const graph = JSON.parse(hub.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1]!)['@graph'];
  const app = graph.find((node: { '@type': string }) => node['@type'] === 'ItemList').itemListElement
    .find((entry: { item: { name: string } }) => entry.item.name === 'STILL');
  expect(app.item.url).toBe(origin + '/still/');
  expect(app.item.inLanguage).toEqual(['ko', 'en', 'ja', 'fr', 'de', 'es', 'it']);
  expect(app.item.installUrl).toBe(stores.en);
  expect(app.item).not.toHaveProperty('softwareVersion');
  expect(app.item.image).toBe(origin + icon);
  expect(hub).toContain('src="' + emblem + '"');
  expect(hub).toContain('/still/assets/charcoal/en/grid.webp');
  expect(hub).not.toMatch(staleRelease);
  expect(app.item.operatingSystem).not.toMatch(unreleased);
  for (const property of ['offers', 'downloadUrl', 'aggregateRating']) {
    expect(app.item).not.toHaveProperty(property);
  }
});

for (const locale of locales) {
  test.describe(locale + ' STILL edition', () => {
    test.use({ javaScriptEnabled: false });

    test('published screenshots, public downloads and legal pages work without JavaScript', async ({ page, request }) => {
      const base = '/still/' + locale + '/';
      await page.goto(base);
      await expect(page.locator('html')).toHaveAttribute('lang', locale);
      for (const region of ['header', 'footer']) {
        const links = page.locator(region + ' .langs a');
        await expect(links).toHaveCount(3);
        await expect(links.and(page.locator('[aria-current="page"]'))).toHaveAttribute('href', base);
        for (const other of locales) {
          await expect(page.locator(region + ' [hreflang="' + other + '"]')).toHaveAttribute('href', '/still/' + other + '/');
        }
      }
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', origin + base);
      await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', origin + base);
      await expect(page.locator('meta[name="apple-itunes-app"]')).toHaveAttribute('content', 'app-id=6840361114');
      for (const lang of [...locales, 'x-default']) {
        const url = origin + '/still/' + (lang === 'x-default' ? '' : lang + '/');
        await expect(page.locator('link[hreflang="' + lang + '"]')).toHaveAttribute('href', url);
      }
      const app = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!).about;
      expect(app.installUrl).toBe(stores[locale]);
      expect(app).not.toHaveProperty('softwareVersion');
      expect(app.image).toBe(origin + icon);
      for (const property of ['offers', 'downloadUrl', 'aggregateRating']) {
        expect(app).not.toHaveProperty(property);
      }
      await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#141416');
      await expect(page.locator('#release p')).toContainText(/무료|Free|無料/);
      expect(await page.content()).not.toMatch(staleRelease);
      await expect(page.locator('#screens')).toContainText(releaseCopy[locale].map);
      const notice = page.locator('.hero .compare-link');
      await expect(notice).toHaveAttribute('href', base + 'compare/');
      await expect(notice).toHaveText(releaseCopy[locale].note);
      await expect(notice).toBeInViewport();
      await expect(page.locator('#update-title')).not.toHaveText(staleRelease);
      for (const feature of releaseCopy[locale].features) {
        await expect(page.locator('#update')).toContainText(feature);
      }
      const prints = page.locator('.icon-prints img');
      await expect(page.locator('.icon-prints')).toHaveAccessibleName(/.+/);
      await expect(prints).toHaveCount(9);
      for (const [i, color] of colors.entries()) {
        await expect(prints.nth(i)).toHaveAttribute('src', '/still/assets/charcoal/icons/' + color + '.webp');
        await expect.poll(() => prints.nth(i).evaluate((el: HTMLImageElement) => el.naturalWidth)).toBe(192);
      }
      expect(app.inLanguage).toEqual(privacyLocales);
      await expect(page.locator('a[href*="apps.apple.com"]')).toHaveCount(2);
      for (const section of ['.hero', '#release']) {
        await expect(page.locator(section + ' .download')).toHaveAttribute('href', stores[locale]);
      }
      await expect(page.locator('#faq details')).toHaveCount(4);
      await expect(page.locator('#faq .contact a')).toHaveAttribute('href', contact);
      await page.locator('#faq summary').first().click();
      await expect(page.locator('#faq details').first()).toHaveAttribute('open', '');
      const landingHtml = await page.content();
      expect(landingHtml).not.toMatch(/release-049|0\.4\.(?:9|12)\b|\/Users\/|appstoreconnect\.apple\.com/i);
      expect(landingHtml).not.toMatch(prohibited);
      expect(landingHtml).not.toMatch(unreleased);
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
      await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', favicon);
      await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute('href', icon);
      const assets = '/still/assets/charcoal/' + locale + '/';
      const updateScreens = page.locator('.feature-screen');
      await expect(updateScreens).toHaveCount(2);
      for (const [index, screen] of ['queue', 'icons'].entries()) {
        await expect(updateScreens.nth(index)).toHaveAttribute('href', assets + screen + '.webp');
        await expect(updateScreens.nth(index)).toHaveAccessibleName(/.+/);
        expect((await request.get(assets + screen + '.webp')).ok()).toBe(true);
      }
      await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', origin + assets + 'library.jpg');
      await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute('content', origin + assets + 'library.jpg');
      expect((await request.get(assets + 'library.jpg')).ok()).toBe(true);
      const share = await page.evaluate(async (src) => {
        const image = new Image();
        image.src = src;
        await image.decode();
        return [image.naturalWidth, image.naturalHeight];
      }, assets + 'library.jpg');
      expect(share).toEqual([1200, 630]);
      expect((await request.get(favicon)).ok()).toBe(true);
      expect((await request.get(icon)).ok()).toBe(true);
      expect((await request.get('/still/assets/app-icon.png')).ok()).toBe(true);
      const brandIcon = page.locator('.brand img');
      await expect(brandIcon).toHaveAttribute('src', emblem);
      expect((await request.get(emblem)).ok()).toBe(true);
      expect((await request.get('/still/assets/app-icon-128.webp')).ok()).toBe(true);
      await expect.poll(() => brandIcon.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);

      const screens = page.locator('.screen img');
      const sources = await screens.evaluateAll(images => images.map(image => image.getAttribute('src')));
      expect(sources).toEqual(['calendar', 'grid', 'calendar', 'filter', 'circle', 'brush', 'card']
        .map(name => assets + name + '.webp'));
      for (const screen of await screens.all()) {
        await screen.scrollIntoViewIfNeeded();
        await expect(screen).toHaveAttribute('alt', /.+/);
        await expect.poll(() => screen.evaluate((img: HTMLImageElement) => {
          const source = img.closest('picture')?.querySelector('source') ?? img;
          return img.naturalWidth > 0 && img.naturalWidth === Number(source.getAttribute('width')) &&
            img.naturalHeight === Number(source.getAttribute('height'));
        })).toBe(true);
        expect(await screen.evaluate(img => img.closest('a')!.getAttribute('href'))).toBe(await screen.getAttribute('src'));
      }

      for (const kind of docs) {
        await page.goto(base);
        await page.locator('footer a[href="' + base + kind + '/"]').click();
        await expect(page.locator('.document-body')).toBeVisible();
        await expect(page.locator('.product-link img')).toHaveAttribute('src', emblem);
        await expect(page.locator('.document-body a[href="' + contact + '"]').first()).toBeVisible();
        const docHtml = await page.content();
        expect(docHtml).not.toMatch(prohibited);
        expect(docHtml).not.toMatch(unreleased);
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
      for (const width of [320, 375, 390, 414, 768, 820, 984, 1280, 1440, 1920]) {
        await page.setViewportSize({ width, height: width < 500 ? 640 : 900 });
        await page.goto('/still/' + locale + '/');
        await page.keyboard.press('Tab');
        await expect(page.locator('.skip')).toBeFocused();
        const metrics = await page.evaluate(() => {
          const controls = Array.from(document.querySelectorAll('.download, .langs a, .footlinks a, .brand'));
          const firstScreen = document.querySelector('.hero-stage .screen')!.getBoundingClientRect();
          const cta = document.querySelector('.hero .download')!.getBoundingClientRect();
          return {
            overflow: document.documentElement.scrollWidth - window.innerWidth,
            clipped: controls.filter(el => el.scrollWidth > el.clientWidth + 1).map(el => el.textContent),
            firstScreen: { left: firstScreen.left, top: firstScreen.top, width: firstScreen.width, right: firstScreen.right },
            ctaBottom: cta.bottom,
          };
        });
        expect(metrics.overflow, locale + ' ' + width).toBe(0);
        expect(metrics.clipped).toEqual([]);
        expect(metrics.firstScreen.left).toBeGreaterThanOrEqual(0);
        expect(metrics.firstScreen.right).toBeLessThanOrEqual(width);
        expect(metrics.firstScreen.width).toBeGreaterThanOrEqual(width < 500 ? width * .68 : 190);
        expect(metrics.firstScreen.top).toBeLessThan(480);
        expect(metrics.ctaBottom).toBeLessThan(720);
      }
      await page.setViewportSize({ width: 1280, height: 800 });
      await expect(page.locator('.hero-stage')).toBeInViewport({ ratio: .99 });
    });

    test('the calendar and Photo Card use the matching localized capture at each width', async ({ page }) => {
      await page.goto('/still/' + locale + '/');
      for (const width of [1440, 820, 390, 720, 721, 959, 960]) {
        await page.setViewportSize({ width, height: 900 });
        const expected = {
          calendar: width >= 960 ? 'tablet' : 'calendar',
          card: width > 720 ? 'card-wide' : 'card',
        };
        for (const [section, name] of Object.entries(expected)) {
          const img = page.locator('.' + section + ' img');
          await img.scrollIntoViewIfNeeded();
          const src = '/still/assets/charcoal/' + locale + '/' + name + '.webp';
          await expect.poll(() => img.evaluate((el: HTMLImageElement) =>
            el.complete && el.naturalWidth > 0 ? new URL(el.currentSrc).pathname : '')).toBe(src);
        }
      }
    });
  });

  test(locale + ' keyboard access to screenshots, zoom, language links and disclosures', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/still/' + locale + '/');
    await expect(page.locator('html')).toHaveCSS('scroll-behavior', 'auto');
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    await page.evaluate(() => { document.documentElement.style.fontSize = ''; });
    const hint = page.locator('.brush-hint');
    await expect(hint).toHaveText({ ko: '눌러서 확대', en: 'Tap to enlarge', ja: 'タップで拡大' }[locale]);
    await hint.scrollIntoViewIfNeeded();
    expect(await hint.evaluate(el =>
      el.getBoundingClientRect().top >= el.previousElementSibling!.getBoundingClientRect().bottom)).toBe(true);
    await hint.click();
    await expect(page.getByRole('dialog').locator('img')).toHaveAttribute('src', new RegExp('/' + locale + '/brush\\.webp$'));
    await page.keyboard.press('Escape');
    await expect(page.locator('.brush')).toBeFocused();
    for (const row of ['.hero-stage', '.library']) {
      const shots = page.locator(row + ' .screen');
      await shots.first().focus();
      await page.keyboard.press('Tab');
      await expect(shots.last()).toBeFocused();
      await expect.poll(() => shots.last().evaluate(el => el.getBoundingClientRect().right)).toBeLessThanOrEqual(390);
      await page.keyboard.press('ArrowLeft');
      await expect(shots.first()).toBeFocused();
      await page.keyboard.press('ArrowRight');
      await expect(shots.last()).toBeFocused();
      await page.keyboard.press('Enter');
      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeVisible();
      await expect(dialog.locator('img')).toHaveAttribute('src', await shots.last().locator('img').evaluate((img: HTMLImageElement) => img.currentSrc));
      await expect(dialog.locator('#preview-caption')).toHaveText((await shots.last().locator('img').getAttribute('alt'))!);
      const zoom = dialog.locator('[data-zoom]');
      await zoom.click();
      await expect(dialog.locator('.preview-image')).toHaveClass(/enlarged/);
      await expect(zoom).toHaveText((await zoom.getAttribute('data-fit'))!);
      await zoom.click();
      await page.keyboard.press('Escape');
      await expect(dialog).not.toBeVisible();
      await expect(shots.last()).toBeFocused();
    }
    for (const disclosure of await page.locator('details').all()) {
      await disclosure.locator('summary').focus();
      await page.keyboard.press('Enter');
      await expect(disclosure.locator('p')).toBeVisible();
    }
    for (const link of await page.locator('.feature-screen').all()) {
      await link.focus();
      await page.keyboard.press('Enter');
      const preview = page.getByRole('dialog');
      await expect(preview.locator('#preview-caption')).toHaveText((await link.getAttribute('data-caption'))!);
      await expect(preview.locator('img')).toHaveAttribute('src', await link.evaluate((el: HTMLAnchorElement) => el.href));
      await preview.locator('[data-zoom]').click();
      await expect(preview.locator('.preview-image')).toHaveClass(/enlarged/);
      await page.keyboard.press('Escape');
      await expect(link).toBeFocused();
    }
    const target = locale === 'en' ? 'ko' : 'en';
    await page.locator('footer a[hreflang="' + target + '"]').click();
    await expect(page.locator('html')).toHaveAttribute('lang', target);
  });

  test(locale + ' enlarged text fits small phones, tablets and desktops', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/still/' + locale + '/');
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    for (const width of [320, 390, 768, 959, 960, 1024, 1440]) {
      await page.setViewportSize({ width, height: width <= 390 ? 640 : 900 });
      const clips = await page.evaluate(() => {
        const controls = document.querySelectorAll('a:not(.screen), summary, h1, h2, p');
        return Array.from(controls)
          .filter(el => el.clientWidth && el.scrollWidth > el.clientWidth + 1)
          .map(el => el.textContent?.trim().slice(0, 45));
      });
      expect(clips, 'clipped text at ' + width).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
      if (locale === 'ja') {
        for (const link of await page.locator('.feature-screen').all()) {
          expect(await link.evaluate(el => {
            const range = document.createRange();
            range.selectNodeContents(el);
            return new Set(Array.from(range.getClientRects(), box => box.top)).size;
          }), 'Japanese link wraps at ' + width).toBe(1);
        }
      }
      const calendar = page.locator('.calendar');
      const selected = new RegExp('/charcoal/' + locale + '/' + (width >= 960 ? 'tablet' : 'calendar') + '\\.webp$');
      await calendar.scrollIntoViewIfNeeded();
      await expect(calendar).toHaveAttribute('href', selected);
      await calendar.click();
      const dialog = page.getByRole('dialog');
      await expect(dialog.locator('.preview-image img')).toHaveAttribute('src', selected);
      await dialog.locator('[data-zoom]').click();
      await expect(dialog.locator('.preview-image')).toHaveClass(/enlarged/);
      await expect(dialog.locator('form button')).toBeInViewport();
      await dialog.locator('form button').click();
      await expect(dialog).not.toBeVisible();
      await expect(page.locator('.calendar')).toBeFocused();
    }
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

test('landing anchors and the language chooser remain usable without redirects from locale URLs', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const lang of locales) {
    await page.goto('/still/' + lang + '/');
    for (const link of await page.locator('.section-nav a').all()) {
      const id = (await link.getAttribute('href'))!;
      await link.click();
      await expect(page).toHaveURL(new RegExp(id + '$'));
      await expect(page.locator(id)).toBeInViewport();
    }
  }
});

test('STILL media files match recorded provenance hashes', () => {
  type Asset = {
    sha256: string;
    source: string | string[];
    source_sha256?: string | string[];
    sourceCommit?: string;
    width: number;
    height: number;
    sourceWidth?: number;
    sourceHeight?: number;
  };
  const provenance = JSON.parse(readFileSync('still/assets/provenance.json', 'utf8')) as {
    release: { appStore: string };
    previousRelease: { version: string; assets: Record<string, Asset> };
    charcoal: { assets: Record<string, Asset> };
    content: Record<string, { page: string; publicListing: string; sha256: string; screenSourceCommit: string }>;
    legacySourceCommit: string;
    legacyAppSourceCommit: string;
    appSourceCommit: string;
    previousIconApproval: { sourceSha256: string; ownerApproval: { item: string; responseId: string } };
    appIconApproval: { sourceSha256: string; ownerConfirmationStatus: string };
    sources: Record<string, Asset>;
  };
  expect(provenance.legacySourceCommit).toBe('167702a');
  expect(provenance.legacyAppSourceCommit).toBe('432fba235a0c35fa195dbe970796ca50dec8b57f');
  expect(provenance.appSourceCommit).toBe('72dba86d6332585ba5a50de4b2a90d23a87af332');
  expect(Object.keys(provenance.sources)).toContain('screenshots/iphone-04-calendar.webp');
  const iconPng = provenance.sources['app-icon.png']!;
  const iconWebp = provenance.sources['app-icon-128.webp']!;
  expect(iconPng.sha256).toBe(iconPng.source_sha256);
  expect(iconPng.sha256).toBe('3fbb4c5f0368a7708d15a9f0ce015e3e3c798455d14040317aa1517f5153cb65');
  expect(iconWebp.source_sha256).toBe(iconPng.sha256);
  expect(provenance.sources['favicon-64.png']?.source_sha256).toBe(iconPng.sha256);
  expect(provenance.sources['charcoal/icons/deep-teal.webp']?.source_sha256).toBe(iconPng.sha256);
  const prints = colors.map(name => provenance.sources['charcoal/icons/' + name + '.webp']!);
  expect(new Set(prints.map(print => print.source_sha256)).size).toBe(9);
  expect(new Set(prints.map(print => print.sha256)).size).toBe(9);
  expect(provenance.appIconApproval.sourceSha256).toBe(iconPng.sha256);
  expect(provenance.appIconApproval.ownerConfirmationStatus).toBe('approved');
  expect(provenance.previousIconApproval.sourceSha256).toBe('70eaa104a1131f84af9d62ef81c1943950ed5e0ab050c6e84637016b92625fa7');
  expect(provenance.previousIconApproval.ownerApproval.item).toBe('#126');
  expect(provenance.previousIconApproval.ownerApproval.responseId).toBe('e1114');
  expect(provenance.previousRelease.version).toBe('0.4.9 (35)');
  expect(provenance.release.appStore).toBe(stores.en);
  for (const locale of locales) {
    const copy = provenance.content[locale]!;
    expect(copy.page).toBe('/still/' + locale + '/');
    expect(copy.publicListing).toBe(stores[locale]);
    expect(copy.screenSourceCommit).toBe(provenance.appSourceCommit);
    expect(copy.sha256).toBe(createHash('sha256').update(readFileSync('still/' + locale + '/index.html')).digest('hex'));
  }
  const captures = ['grid', 'calendar', 'tablet', 'filter', 'circle', 'brush', 'card', 'card-wide'];
  const published = locales.flatMap(locale =>
    captures.map(name => 'release-049/' + locale + '/' + name + '.webp'));
  expect(Object.keys(provenance.previousRelease.assets).sort()).toEqual(published.sort());
  const charcoalFiles = locales.flatMap(locale =>
    [...captures, 'queue', 'icons'].map(name => 'charcoal/' + locale + '/' + name + '.webp')
      .concat('charcoal/' + locale + '/library.jpg'));
  expect(Object.keys(provenance.charcoal.assets).sort()).toEqual(charcoalFiles.sort());
  const allAssets = { ...provenance.sources, ...provenance.previousRelease.assets, ...provenance.charcoal.assets };
  for (const collection of ['charcoal', 'release-049']) {
    for (const locale of locales) {
      const directory = collection + '/' + locale + '/';
      const expected = Object.keys(allAssets).filter(name => name.startsWith(directory));
      const actual = readdirSync('still/assets/' + directory).map(file => directory + file);
      expect(actual.sort()).toEqual(expected.sort());
    }
  }
  for (const [name, entry] of Object.entries(provenance.charcoal.assets)) {
    if (name.endsWith('library.jpg')) {
      expect([entry.width, entry.height]).toEqual([1200, 630]);
      const directory = name.slice(0, -'library.jpg'.length);
      const sources = [directory + 'calendar.webp', directory + 'grid.webp', 'charcoal/icons/deep-teal.webp'];
      expect(entry.source).toEqual(sources);
      expect(entry.source_sha256).toEqual(sources.map(file => allAssets[file]!.sha256));
    } else {
      expect(entry.source).toBe(name.replace('charcoal/', '').replace('.webp', '.png'));
      expect(entry.sourceCommit).toBe(provenance.appSourceCommit);
      expect(entry.source_sha256).toMatch(/^[a-f0-9]{64}$/);
      expect(Math.abs(entry.height - entry.width * entry.sourceHeight! / entry.sourceWidth!), name).toBeLessThan(1);
      const previous = provenance.previousRelease.assets[name.replace('charcoal/', 'release-049/')];
      if (previous) expect(entry.sha256).not.toBe(previous.sha256);
    }
  }
  for (const [name, entry] of Object.entries(allAssets)) {
    const hash = createHash('sha256').update(readFileSync('still/assets/' + name)).digest('hex');
    expect(hash, name).toBe(entry.sha256);
  }
});
