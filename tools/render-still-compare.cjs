// Run on macOS after npm run generate. Uses the site's system fonts and local assets only.
const { chromium } = require('playwright');
const { readFileSync, writeFileSync } = require('node:fs');
const { createHash } = require('node:crypto');
const { resolve } = require('node:path');

const root = resolve(__dirname, '../still');
const asset = file => resolve(root, 'assets', file);
const manifest = asset('provenance.json');
const provenance = JSON.parse(readFileSync(manifest, 'utf8'));
const hash = data => createHash('sha256').update(data).digest('hex');
const source = ['compare/robin-up.webp', 'compare/robin-down.webp', 'charcoal/icons/deep-teal.webp'];
const sourceHashes = source.map(file => hash(readFileSync(asset(file))));
const [up, down, icon] = source.map(file => 'data:image/webp;base64,' + readFileSync(asset(file)).toString('base64'));
const titles = {
  ko: '두 사진을 함께 확대·이동',
  en: 'Zoom &amp; pan together',
  ja: '2枚を同時に拡大・移動',
};

async function render() {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
    for (const [lang, title] of Object.entries(titles)) {
      await page.setContent(`<!doctype html><html lang="${lang}"><style>
        body { margin: 0; background: #141416; color: #f7f7f8; text-align: center;
               font: 600 30px/1 "Avenir Next", "Apple SD Gothic Neo", "Hiragino Sans", sans-serif; }
        header { display: flex; align-items: center; justify-content: center; gap: 12px;
                 margin: 34px 0 12px; letter-spacing: .055em; }
        header img { width: 42px; border-radius: 22%; }
        strong { font-weight: 600; font-size: 52px; line-height: 1.3; letter-spacing: -.035em; white-space: nowrap; }
        main { position: absolute; top: 180px; left: 112px; display: flex; gap: 16px; }
        main img { width: 480px; height: 408px; object-fit: cover; object-position: 41% 50%; border-radius: 22px; }
        svg { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%);
              padding: 18px; background: #141416; border-radius: 50%; color: #ff9347; }
      </style><header><img src="${icon}">STILL</header><strong>${title}</strong>
      <main><img src="${up}"><img src="${down}">
        <svg width="60" height="60" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
          <path d="M9 7H7a5 5 0 0 0 0 10h2m6 0h2a5 5 0 0 0 0-10h-2M7 12h10"/>
        </svg>
      </main></html>`);
      // Keep every word inside a centered square crop, including at small card sizes.
      const box = await page.locator('strong').boundingBox();
      if (box.x < 300 || box.x + box.width > 900) throw new Error('Title exceeds mobile safe area: ' + title);
      const bytes = await page.screenshot({ type: 'jpeg', quality: 92 });
      for (const file of ['compare/robin-' + lang + '.jpg', 'compare/linked-' + lang + '.jpg', 'compare/' + lang + '.jpg']) {
        writeFileSync(asset(file), bytes);
        provenance.sources[file] = {
          source, source_sha256: sourceHashes, width: 1200, height: 630, sha256: hash(bytes),
          description: 'Two poses of the same European robin with a link icon for synchronized zoom and pan.',
        };
      }
      provenance.content[lang].sha256 = hash(readFileSync(resolve(root, lang, 'index.html')));
    }
    writeFileSync(manifest, JSON.stringify(provenance, null, 2) + '\n');
  } finally {
    await browser.close();
  }
}

render().catch(error => { console.error(error); process.exitCode = 1; });
