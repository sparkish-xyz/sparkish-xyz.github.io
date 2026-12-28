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
