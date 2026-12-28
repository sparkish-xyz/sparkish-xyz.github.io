# Checking the STILL comparison

Run the browser checks from the repository root.

```sh
npx playwright test tests/still-compare.spec.ts
npx playwright test tests/still-compare.spec.ts --browser=webkit
lean tests/still-compare/Zoom.lean
```

The multi-touch test uses Chromium's input protocol. Both engines exercise the touch controls, CSS transforms, decoder, selection races, cleanup, and mocked sharing. The test images are existing public site assets.

`Zoom.lean` uses Lean 4 and Std. A point is represented as a fraction of each frame on each axis. The proof checks anchor preservation when it fits, common relative position, clipping bounds and identity at 1×. Browser tests additionally check floating-point transforms and allow one CSS pixel of painting error. Removing the lower bound in a temporary copy makes the coverage proof fail.

Run TLC in a temporary directory to keep generated traces out of the site. Set `TLA_JAR` to the absolute path of an installed tla2tools.jar.

```sh
work=$(mktemp -d)
cp tests/still-compare/Pair.* "$work/"
cd "$work"
java -cp "$TLA_JAR" tlc2.TLC Pair
sed 's/Guard = TRUE/Guard = FALSE/' Pair.cfg > Stale.cfg
java -cp "$TLA_JAR" tlc2.TLC -config Stale.cfg Pair
```

The first run checks up to four distinct file selections with interleaved reset, cancel, replacement, success and failure. A pair is displayed only after both decodes. The second run intentionally removes the pending-selection check and must find a stale pair. The matching browser cases delay the second real decode, then reset, replace, cancel or leave the page. The abstract model covers ordering. Browser resource use, permissions and network activity require separate testing.

## Two moments on the same branch

The two 2048 × 1536 robin photos share one CSS cover crop in the 439 × 587 portrait frames. The eye and beak of each pose fit inside the central third of the frame, so a center tap shows both at 3×. The same affine map in `Zoom.lean` operates on normalized frame coordinates after this static crop. Local pairs still use their own aspect ratios. In `Pair.tla`, `Sample` means neither pane contains a user selection. Neither the sample content nor the framing changes the order of choosing, decoding, canceling, replacing or resetting a pair.

Browser checks cover both source URLs and distinct response bytes, the shared framing, the absence of filters and quiz copy, linked transforms and the actual JPEG pixels at all three card URLs per language. The media provenance test also verifies the sample hashes. Run `npx playwright test tests/still-compare.spec.ts --grep 'unfiltered|all card'` outside CI with a clean archive of `a8a4041` served at the configured local port (8080). The old pair and card checks must fail. To exercise duplication, serve an isolated copy of the new site with the file at `robin-down.webp` replaced by a copy of `robin-up.webp`. The three `unfiltered` checks must reject the identical bytes even though the URLs differ. Stop that server before running the normal tests.
