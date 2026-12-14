# Lean Build — installable app (PWA)

Five files, all of them relative, so the folder works at a domain root or under a subpath
(for example `https://<user>.github.io/<repo>/`).

| file | what it is |
| --- | --- |
| `index.html` | the app itself, one self-contained file (v56) |
| `manifest.webmanifest` | name, icons, colours, standalone display, scope `./` |
| `sw.js` | the service worker: cache-first, so the app opens with no connection |
| `icon.png` | the icon, 512×512, his artwork |
| `icon-maskable.png` | the same artwork at 80% on a `#070708` field, for Android's mask |

## Publishing
1. Put these five files in the repo root (this README is optional).
2. Settings → Pages → Source: "Deploy from a branch", branch `main`, folder `/ (root)`.
3. Open the link GitHub gives you, then use the browser's "Add to Home screen" / "Install".

## The icon
Two icon files, both 512×512: `icon.png` is the artwork itself (the manifest's `any` entry and the
Apple touch icon), and `icon-maskable.png` is the same artwork at 80% on a `#070708` field for the
manifest's `maskable` entry, so Android's round or squircle mask trims the black field rather than the
art. Replacing the icon means replacing both: `icon.png` with a square 512×512 PNG, and
`icon-maskable.png` with that same image scaled to 80% and centred on `#070708`.

## A new build of the app
Replace `index.html`, then change `CACHE` in `sw.js` (for example `lean-build-v57-1`). The new worker
drops the old cache and serves the new file; without the change a phone could keep the old app.
The worker never touches localStorage, so ticks, meals, weights and sets survive an update.
