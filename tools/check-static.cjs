const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');

function hasFile(relativePath) {
  return fs.existsSync(path.join(root, relativePath));
}

function missingPaths(paths) {
  return paths.filter((relativePath) => !hasFile(relativePath));
}

function reportGroup(label, paths) {
  const missing = missingPaths(paths);

  if (missing.length === 0) {
    return true;
  }

  console.error(`[check-static] Missing ${label}:`);
  for (const relativePath of missing) {
    console.error(`- ${relativePath}`);
  }

  return false;
}

const requiredRootFiles = [
  'index.html',
  'CNAME',
  'robots.txt',
  'sitemap.xml',
  'llms.txt',
  'app-ads.txt',
  'package.json',
  'package-lock.json',
  'playwright.config.ts',
  'tsconfig.json',
];

const requiredRouteFiles = [
  ...JSON.parse(fs.readFileSync(path.join(root, 'site-src/routes.json'), 'utf8')).lookfold,
  ...JSON.parse(fs.readFileSync(path.join(root, 'site-src/routes.json'), 'utf8')).still,
  'alarmcrew/index.html',
  'alarmcrew/en/index.html',
  'alarmcrew/ja/index.html',
  'en/index.html',
  'ja/index.html',
  'ko/index.html',
  'aquatick/index.html',
  'aquatick/en/index.html',
  'aquatick/ja/index.html',
  'aquatick/ko/index.html',
  'kinetto/index.html',
  'kinetto/ja/index.html',
  'kinetto/ko/index.html',
  ...JSON.parse(fs.readFileSync(path.join(root, 'site-src/routes.json'), 'utf8')).legal,
  ...JSON.parse(fs.readFileSync(path.join(root, 'site-src/routes.json'), 'utf8')).guides,
];

const requiredAssetFiles = [
  'lookfold/assets/app-icon.png',
  'lookfold/assets/lookfold.css',
  'still/assets/app-icon.png',
  'still/assets/app-icon-128.webp',
  'still/assets/favicon-64.png',
  ...['ko', 'en', 'ja'].flatMap(lang =>
    ['portrait.webp', 'grid.webp', 'calendar.webp', 'tablet.webp', 'filter.webp',
      'circle.webp', 'brush.webp', 'card.webp', 'card-wide.webp', 'queue.webp', 'icons.webp', 'share.jpg']
      .map(file => `still/assets/charcoal/${lang}/${file}`)),
  'still/assets/still.css',
  'still/assets/still.js',
  'still/assets/provenance.json',
  'assets/firebase-config.js',
  'assets/site-analytics.js',
  'legal/assets/legal.css',
  'guides/assets/guides.css',
  'alarmcrew/assets/alarmcrew.css',
  'alarmcrew/assets/alarmcrew.js',
  'alarmcrew/assets/app-icon.png',
  'alarmcrew/assets/morning-friends-800.webp',
  'assets/aquatick-app-icon.png',
  'assets/cat-empty.png',
  'assets/cat-hero.png',
  'assets/cat-thirsty.png',
  'assets/screenshot-iphone-home.png',
  'assets/screenshot-iphone-history.png',
  'assets/screenshot-iphone-settings.png',
  'assets/screenshot-watch-home.png',
  'aquatick/assets/aquatick-app-icon.png',
  'aquatick/assets/aquatick-site.css',
  'aquatick/assets/aquatick-site.js',
  'aquatick/assets/cat-empty.png',
  'aquatick/assets/cat-hero.png',
  'aquatick/assets/cat-thirsty.png',
  'aquatick/assets/screenshot-iphone-home.png',
  'aquatick/assets/screenshot-iphone-history.png',
  'aquatick/assets/screenshot-iphone-settings.png',
  'aquatick/assets/screenshot-watch-home.png',
  'kinetto/assets/app-icon.png',
  'kinetto/assets/kinetto.css',
];

let hasFailure = false;

hasFailure = !reportGroup('root files', requiredRootFiles) || hasFailure;
hasFailure = !reportGroup('route files', requiredRouteFiles) || hasFailure;
hasFailure = !reportGroup('asset files', requiredAssetFiles) || hasFailure;

if (hasFailure) {
  process.exit(1);
}

console.log('[check-static] Required root, route, and asset files are present.');
