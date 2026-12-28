# sparkish-xyz.github.io

Static GitHub Pages site for **Sparkish** apps.

## Structure

```
/
├── index.html              # Sparkish app catalog (hub)
├── CNAME                   # GitHub Pages canonical domain: sparking.win
├── robots.txt
├── sitemap.xml
├── llms.txt
├── app-ads.txt             # AdMob domain root (must stay here)
├── assets/                 # Legacy mirror of AquaTick assets (old /assets/ URLs)
├── ko/ en/ ja/             # Legacy redirect stubs → /aquatick/ko|en|ja/
├── aquatick/
    ├── index.html          # AquaTick language chooser + auto-redirect
    ├── ko/ en/ ja/         # Localized landing pages
    └── assets/             # AquaTick images (canonical paths)
└── kinetto/
    ├── index.html          # English canonical landing page
    ├── ko/ ja/             # Korean and Japanese landing pages
    └── assets/             # KINETTO app icon and landing-page CSS
```

When AquaTick images change, update **`aquatick/assets/`** and copy the same files into **`assets/`** (legacy mirror).

## URLs

| Path | Purpose |
|------|---------|
| `/` | Sparkish portfolio hub (AquaTick, KINETTO, AlarmCrew, Lookfold, and STILL) |
| `/aquatick/` | AquaTick language detector / chooser |
| `/aquatick/ko/`, `/aquatick/en/`, `/aquatick/ja/` | Localized AquaTick landings |
| `/ko/`, `/en/`, `/ja/` | Legacy stubs → redirect to `/aquatick/ko|en|ja/` |
| `/assets/*` | Legacy mirror of `/aquatick/assets/*` (same files, not a redirect) |
| `/kinetto/` | KINETTO English canonical landing page |
| `/kinetto/ko/`, `/kinetto/ja/` | KINETTO Korean and Japanese landing pages |
| `/alarmcrew/` | AlarmCrew Korean canonical landing page |
| `/alarmcrew/en/`, `/alarmcrew/ja/` | AlarmCrew English and Japanese landing pages |
| `/legal/`, `/legal/ko/`, `/legal/ja/` | Localized app support and legal document index |
| `/aquatick/privacy/` | AquaTick's original English privacy policy |
| `/aquatick/en/terms/`, `/aquatick/ko/terms/`, `/aquatick/ja/terms/` | Apple Standard EULA information |
| `/aquatick/en/support/`, `/aquatick/ko/support/`, `/aquatick/ja/support/` | Localized AquaTick support |
| `/kinetto/privacy/`, `/kinetto/terms/`, `/kinetto/support/` | KINETTO English documents (also under `/kinetto/ko/` and `/kinetto/ja/`) |
| `/alarmcrew/privacy/`, `/alarmcrew/terms/`, `/alarmcrew/support/` | AlarmCrew Korean documents |
| `/alarmcrew/delete-account/` | Korean and English account/data deletion instructions |
| `/still/` | STILL language detector / chooser |
| `/still/{ko,en,ja}/compare/` | Linked photo comparison demo and iPhone / iPad guide |
| `/still/ko/`, `/still/en/`, `/still/ja/` | Localized STILL landing pages |
| `/still/{ko,en,ja}/{support,terms}/`, `/still/{ko,en,ja,fr,de,es,it}/privacy/` | Localized STILL support, terms, and 7-language privacy documents |

AquaTick hreflang **x-default** is `https://sparking.win/aquatick/`.

All landing-page support and policy links now open this project's static HTML.
The shared document layout includes app navigation, a section contents list,
available-language links, keyboard access, mobile layout, and print styles. It
requires no JavaScript, API calls, or new dependencies. Authored source and
migration details live in `site-src/legal/`; run `npm run generate` after editing.
Original policy languages and effective dates are retained. AquaTick's terms
page links to its existing Apple Standard EULA on Apple's official website.

### STILL — Quiet iOS Photo Gallery

`/still/` chooses the reading language; `/still/{ko,en,ja}/` contains the product overview for STILL. Support and terms live under `/still/{ko,en,ja}/`, and the privacy policy is published in 7 languages (`/still/{ko,en,ja,fr,de,es,it}/privacy/`). Edit `site-src/templates/still/` and `site-src/legal/content/still/`, then run `npm run generate`, `npm run check`, and `npx playwright test tests/still.spec.ts`.

[STILL on the App Store](https://apps.apple.com/app/id6840361114) is free. The localized home pages use Korean, country-neutral and Japanese links. The comparison pages link to KR, US and JP respectively. Keep release numbers out of evergreen copy. See `still/assets/provenance.json` for the approved samples and screenshots.

The comparison pages load only local assets, with no analytics. The demo uses two photographs by Timotej Velkov from [one European robin observation](https://www.inaturalist.org/observations/337669716). Both [head raised](https://www.inaturalist.org/photos/613895837) and [head lowered](https://www.inaturalist.org/photos/613895849) are [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). See `still/assets/provenance.json` for the original URLs, hashes and identical WebP encoding settings. Both photos retain the full source dimensions and use a common portrait framing on the page. Optional JPEG/PNG pairs are checked and decoded in memory, then cleared on reset or page exit. Share only the canonical demo URL. Run `node tools/render-still-compare.cjs` on macOS with Playwright Chromium to rebuild the localized cards, their legacy URL copies and provenance after site generation. Run `npx playwright test tests/still-compare.spec.ts` to verify the demo. See `tests/still-compare/` for the zoom and replacement specifications.

### Lookfold — Closet & Outfit Journal

`/lookfold/` chooses the reading language; `/lookfold/{ko,en,ja}/` contains the
pre-release product overview. Each locale has its own support, privacy and terms
pages. Edit `site-src/templates/lookfold/` and `site-src/legal/content/lookfold/`,
then run `npm run generate`, `npm run check` and `npx playwright test tests/lookfold.spec.ts`.

Product source: LookFold commit `c61fdf7`, especially
`docs/product/01-product-brief.md`, the app's data flows and release legal material.
See `lookfold/assets/provenance.json` for the original icon, localized release
screens, crop coordinates, and file hashes. These screens contain sample records
and English-language app UI. The marketing languages are Korean, English and
Japanese. The app is not submitted for review; do not add purchase links, store
badges or release dates without a verified status change.

### AlarmCrew landing page

AlarmCrew targets friends building a shared morning routine. Its story is shared wake-up status → personal alarm settings → finding friends → practical FAQ → platform availability. The user chose a friendly black/orange direction; the page uses an alternating Split Studio layout, the original app icon, three actual iOS screens localized in Korean/English/Japanese, and one decorative generated morning illustration.

As of **October 1, 2026**, the user confirmed the iOS app is publicly released. The hero and release section link to `https://apps.apple.com/app/id6812283770`. Android remains in preparation for Google Play; no Android store button is shown. The product source is `/Users/byunghak/Documents/vscode_workspace/AlarmCrew`. Source code, rather than older PRD plans, establishes the 8-character Crew invites, separate friend/Crew membership, personal alarms, five-minute snooze, and wake-up status. Rankings, gift alarms, and guaranteed waking are not advertised.

Edit `site-src/templates/alarmcrew/` and run `npm run generate`, then `npm run check` and `npx playwright test tests/alarmcrew.spec.ts`. Product tokens are namespaced `--ac-*` in `/tokens.css`; page CSS/JS are snapshot templates copied by the existing generator. Change launch status consistently across all three pages, the hub, JSON-LD, `llms.txt`, and route tests. App release and website publishing are separate: this change prepares committed static output for the existing GitHub Pages workflow.

See `alarmcrew/assets/README.md` for screenshot provenance and the illustration prompt. The page uses the shared Firebase Analytics module described below and adds no signup forms or third-party font requests.

### KINETTO release status

KINETTO source lives in `site-src/templates/kinetto/` and is published at `/kinetto/`, `/kinetto/ko/`, and `/kinetto/ja/`. It is an iOS coming-soon landing page; Android is planned for later. It has no signup form, email collection, or store button.

The story follows private running records → anonymous Crew growth → Cheer and Relay → privacy → FAQ → launch status. The Pulse Trail palette and product claims follow KINETTO’s PRD, glossary, privacy rules, and landing specification. The icon and three Runner images are copied unchanged from KINETTO’s iOS assets (`AppIcon.appiconset/AppIcon.png` and `FeatureOnboarding/Resources/onboarding-runner-01…03.png`). The run summary is a labelled concept with sample data, not a screenshot or a real activity record.

Edit `site-src/templates/kinetto/`, run `npm run generate`, then `npm run check`. Safari was used for this delivery’s desktop/mobile visual review, locale navigation, and native menu/FAQ keyboard interaction. The layout and navigation work without JavaScript; analytics uses the shared module below.

### AquaTick motion landing page

The October 4 redesign combines a restrained two-line headline, overlapping native app captures, a floating navigation capsule, a native-scroll logging close-up, a dark Watch chapter, and keyboard-accessible Cup Vault / History tabs. The desktop hero stays in view while the headline recedes and the captures spread and enlarge; its curved foreground keeps the download action visible. It uses real localized screen captures and user-requested screen recordings. Smaller viewports and reduced-motion users get a regular vertical story. Static HTML remains complete without JavaScript.

Author new styles in `site-src/styles/aquatick/07-scroll-story.css`, behavior in `site-src/scripts/aquatick/05-scroll-story.js`, and content in the three existing localized templates. GSAP 3.14.2 is pinned and served locally from the JS manifest; update instructions are in `site-src/scripts/aquatick/vendor/NOTICE.md`. Run `npm run build:css`, `npm run build:js`, `npm run generate`, `npm run check`, and `npm test`. The asset provenance is in `aquatick/assets/landing/README.md`.

### AquaTick 2.0 preview and cat collection

The November 4 update replaces all three locales' Home, Cup Vault, History and
quick-add recordings with native 2.0.0 (163) captures. A new `#cats` section presents
Classic, Witch and Milk Teddy with the native collection screen. Pointer and
keyboard tabs preview the official artwork; without JavaScript all three remain
readable. Five independently selected app color themes include Beige. Event and
Pro availability follow native commit `1bc5a4e2`; the page labels unverified store
availability as a 2.0 preview.

Source additions: `site-src/styles/aquatick/08-cat-collection.css` and
`site-src/scripts/aquatick/06-cat-collection.js`. Media hashes and capture details
are in `aquatick/assets/landing/provenance-20261104.json` and the adjacent README.
Run the existing build/generate/check commands and `npm test`; cat interaction,
localization, narrow layouts and no-JS access are covered by `tests/aquatick-cats.spec.ts`.

### AquaTick language preference

`localStorage.aquaLangPref` (`ko` | `en` | `ja`) is a **UX-only**, same-origin preference for the language chooser. It is not authentication and can be changed by any script on this origin.

## Firebase Analytics

The Firebase project [`sparkish-landingpage`](https://console.firebase.google.com/project/sparkish-landingpage/overview) uses the free Spark plan. Its registered web app is **Sparkish Landing Page**, linked to GA4 property **557581612** and measurement ID **`G-JFG6NYZJ9K`**.

The hub and all twelve localized product landings load `/assets/site-analytics.js`. Firebase App and Analytics SDK 12.19.0 load from Google's CDN. The module logs one `page_view` per page and `app_store_click` for App Store links, with `app_name`, `page_language`, and `page_path`; clicks also include `link_url` and `placement`. The Firebase initialization disables automatic page views to avoid counting the explicit event twice. Redirects, the AquaTick language chooser, guides, and legal documents do not load analytics.

GA4 has event-scoped custom dimensions **Landing app** (`app_name`), **Landing language** (`page_language`), and **CTA placement** (`placement`) registered for report breakdowns.

Production collection is limited to `sparking.win` and the legacy `sparkish-xyz.github.io` hostname. Local previews stay untracked unless opened with `?analytics_debug=1`, which enables Firebase DebugView. Unsupported browsers or blocked SDK requests leave the landing usable. The public web configuration lives in `site-src/templates/assets/firebase-config.js`; edit the source templates and run `npm run generate`. `tests/analytics.spec.ts` verifies production/local behavior and events using mocked SDKs, without sending test-suite traffic to GA.

Setup follows the [Firebase web Analytics guide](https://firebase.google.com/docs/analytics/web/get-started). Publishing the generated changes through GitHub Pages enables collection on the public site.

## Canonical domain and deployment

The canonical production origin is **https://sparking.win**. The repository name
and GitHub remote remain `sparkish-xyz/sparkish-xyz.github.io`. Edit
`site-src/templates/CNAME` (hostname only) and run `npm run generate`; the generator
and parity check own the published root `CNAME`, just like `robots.txt` and the sitemap.
All canonical, social, language-alternate, structured-data and crawl URLs use the
new origin. Routes, store links, `/ko/` / `/en/` / `/ja/` redirect stubs, and the
legacy `/assets/` mirror are unchanged.

Repository preparation alone does not configure public routing. The deployment
operator must publish the generated files, register `sparking.win` as the GitHub
Pages custom domain, point its DNS to GitHub Pages, and verify the HTTPS certificate
before enforcing HTTPS. If `www.sparking.win` is configured, verify its redirect
to the apex as well. Verify the old `sparkish-xyz.github.io` host redirects with
paths intact after GitHub Pages accepts the custom domain; do not remove legacy
paths. Existing app-bundled/store URLs and any analytics dashboard website URL
settings are managed outside this repository.

After publishing, check the root and a localized landing over HTTPS, the old-host
redirect, `/CNAME`, `/robots.txt`, and `/sitemap.xml`. Local tests verify generated
content and browser behavior, not DNS, TLS issuance, or GitHub Pages settings.

## Local preview

```bash
python3 tools/serve-static.py
# Hub: http://127.0.0.1:8080/
# AquaTick KO: http://127.0.0.1:8080/aquatick/ko/
```

## Tests

```bash
npm test
```

Runs Playwright checks against `http://127.0.0.1:8080` (starts `python3 tools/serve-static.py` automatically). Install dependencies with `npm ci` and the test browser with `npx playwright install chromium` first. `tests/domain.spec.ts` covers the generated CNAME and canonical domain metadata across all public routes; `tests/analytics.spec.ts` proxies production hosts to the local server and mocks Firebase, with unmatched external HTTPS traffic blocked.

## Design review (optional)

Requires a local server (absolute `/aquatick/assets/` paths):

```bash
python3 tools/serve-static.py &
npm run capture:local
npm run capture:deployed
```

Captures are generated under `design-review-screenshots/<phase>/` and are intentionally gitignored.
The capture script only accepts `http://127.0.0.1:8080` / `localhost:8080`, `sparking.win`, or the legacy `sparkish-xyz.github.io` URLs via `TARGET_URL`. `npm run capture:deployed` targets `https://sparking.win/aquatick/ko/`.

## CI

GitHub Actions (`.github/workflows/test.yml`) runs `npm test` on push/PR to `main`.
