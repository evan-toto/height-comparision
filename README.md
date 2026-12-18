# ScaleScope — Height & Animal Size Comparison Tools

**Live demo:** <https://seeheight.com/>

A visual comparison site: add people or animals, see them drawn to scale on one
baseline, switch units, share the configuration in a URL and export a PNG.
Built with the Next.js App Router, TypeScript, Tailwind CSS v4 and inline SVG.

Implements the MVP in `Height_Animal_Comparison_Implementation_Plan.md`.

## Quick start

```bash
pnpm install
cp .env.example .env.local     # optional, defaults are fine for local work
pnpm dev                       # http://localhost:3000
```

```bash
pnpm typecheck        # tsc --noEmit
pnpm test             # vitest (50 tests)
pnpm validate:data    # data gate: sources, ranges, slug/asset integrity
pnpm figures          # trace assets/source/people/*.png into src/data/human-figures.json
pnpm gen:silhouettes  # regenerate public/silhouettes/*.svg from the shape library
pnpm build            # production build
```

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Home: both tools, popular comparisons, dataset browse |
| `/height-comparison/` | Height tool (people, custom heights) |
| `/animal-size-comparison/` | Animal tool, four measurement dimensions |
| `/height-difference-calculator/` | Two-value difference calculator |
| `/couple-height-comparison/` | Two-person preset |
| `/people/`, `/people/[group]/` | Actor / singer / athlete / reference lists |
| `/people/[slug]/` | Person profile |
| `/animals/`, `/animals/[group]/` | Mammals / marine / birds / reptiles |
| `/animals/[slug]/`, `/dinosaurs/[slug]/` | Animal and dinosaur profiles |
| `/compare/[slug]/` | Featured comparison pages |
| `/about/`, `/contact/`, `/privacy-policy/`, `/terms/` | Static pages |
| `/silhouettes/` | Internal QA grid (noindex, not in the sitemap) |
| `/sitemap.xml`, `/robots.txt` | Generated from the data |

Trailing slashes are canonical (`trailingSlash: true`), and every canonical URL
is built through `absoluteUrl()` in `src/lib/seo/site.ts`.

## How the comparison engine works

1. **Every value is normalised to centimetres** (`src/lib/comparison/units.ts`).
   Display units are applied only when rendering, so switching units never moves
   the geometry.
2. **Dimensions never mix.** `height`, `shoulder_height`, `body_length`,
   `total_length` and `wingspan` are separate measurement definitions
   (`src/lib/comparison/dimensions.ts`). Only identical dimensions can share a
   canvas; `weight` is a scalar and is never plotted as length.
3. **Silhouettes declare their measurement line.** Each shape in
   `src/lib/silhouette/shapes.ts` carries a `content` box (its true ink bounds)
   plus per-dimension spans. A giraffe's shoulder-height span ends at the
   withers, so the neck is *not* counted twice when comparing shoulder heights.
4. **Layout** (`src/lib/comparison/layout.ts`) computes one scale factor for the
   whole set. Vertical views stand everyone on a shared baseline; horizontal
   views share a left origin and grow the canvas instead of squeezing tall
   animals.

### Share URLs

State is encoded as base64url JSON with a `schemaVersion`. Decoding validates
the version, unit, dimension, subject count (≤ 10) and value ranges, and drops
anything malformed rather than throwing. Tool pages canonicalise to the clean
URL, so `?state=` never creates an indexable duplicate.

## Data

```
src/data/
  entities/people.json      (106 entries, 23 with a profile page)
  entities/animals.json     (65 entries, 33 with a profile page)
  entities/dinosaurs.json   (12 entries, all with a profile page)
  comparisons/featured.json (28 curated comparisons)
  categories/*.json         (category landing copy)
  assets.json               (silhouette licence registry, CC0)
```

Every measurement carries a `dimension`, `value`, `unit`, `measurement_type`
and optional `min_value`/`max_value`. Every entity carries sources with an
access date and a written measurement definition.

**Indexability is explicit.** `seo.indexable` decides whether an entity gets a
profile page and a sitemap entry. Entries without a curated profile stay usable
inside the tool and are listed on category pages with a *Compare* action. This
is deliberate: no page is generated purely by swapping a name.

`pnpm validate:data` enforces all of the above and fails the pipeline on:
duplicate ids/slugs, non-positive values, `min > max`, missing sources, missing
measurement definitions, unknown silhouettes, and comparison presets that mix
dimensions.

## Silhouettes

Two kinds of artwork, one coordinate system (measured in centimetres, fill is
`currentColor`; nothing is fetched at runtime).

**Animals and dinosaurs** are parametric prims authored directly in
`src/lib/silhouette/shapes.ts`.

**Human figures** are single-path vectors traced from the source renders in
`assets/source/people`:

```bash
pnpm figures        # python3 scripts/build-figures.py; needs Pillow + potrace
```

The pipeline is `scripts/png-to-svg.py`: alpha mask (the renders are true RGBA
cut-outs, so no colour guesswork) → blur → 3× supersample → potrace → plain
absolute coordinates, normalised to a 1000-unit tall ink box. Every run scores
itself — IoU / missing / excess against the source alpha mask — and lands at
IoU ≈ 0.9975 with ~180 anchors per figure. Output goes to
`src/data/human-figures.json`, which `shapes.ts` consumes.

- `src/lib/silhouette/shapes.ts` — geometry + `content` bounds + spans
- `src/components/silhouette/Silhouette.tsx` — nested SVG renderer
- `public/silhouettes/**` — generated files (`pnpm gen:silhouettes`)
- `src/data/assets.json` — licence record per asset (CC0 1.0)

To add a parametric shape: write the prims, add it to `SHAPES`, then measure its
ink bounds and update `content`. To add a traced figure: drop the render in
`assets/source/people`, add it to `FIGURES` in `scripts/build-figures.py`, and
rerun the script. The `/silhouettes/` QA page renders every shape at a fixed
height for review.

## png2svg — raster to SVG

`scripts/png-to-svg.py` turns a PNG/JPG/WebP into a clean SVG with potrace.
Install it once as a command:

```bash
ln -s "$(pwd)/scripts/png-to-svg.py" ~/.local/bin/png2svg   # needs Pillow + potrace
png2svg render.png                                        # render.svg next to it
png2svg figures/ -r -d out/ --height 1000 --fill currentColor --crop
python3 -m unittest tests/png_to_svg_test.py              # 23 tests, tracing ones need potrace
```

Pipeline: soft mask (alpha channel when present, else colour distance from
the border colour with an Otsu threshold) → blur → 3× supersample → potrace →
plain absolute coordinates. Measured on an 864×1152 figure as IoU between the
rasterised SVG and the PNG's own alpha mask:

| variant | IoU | anchors | bytes |
| --- | --- | --- | --- |
| reference SVG generated by Gemini for the same figure | 0.9964 | 185 | 7.9 KB |
| potrace 1.16 defaults | 0.9958 | 173 | 6.3 KB |
| 3× supersample, no blur | 0.9988 | 347 | 13.7 KB |
| 3× supersample + blur (default) | 0.9977 | 188 | 7.7 KB |
| VTracer 1.0 binary/spline, same mask | 0.9962 | 390 | 11.4 KB |

Supersampling recovers the sub-pixel boundary; the blur is what stops the
supersampled trace from following edge noise (and doubling the anchor count).
Transparent inputs give the best result. For opaque ones: `--mode dark|light`
forces luminance, `--bg '#ffffff'` pins the background, `--threshold` overrides
Otsu (raise it when the figure has a dark halo that gets traced), `--denoise 3`
helps on grainy or JPEG inputs, `--mode color` stacks one potrace layer per
palette colour for flat-colour art. `--preset smooth|balanced|detail` shifts the
detail/anchor trade-off. 1-bit art (screenshots, GIF) skips blur and
supersampling automatically — there is no anti-aliased edge to recover.

Every run prints its own fidelity (`--verify`, on by default): the path is
rasterised back with an even-odd scanline fill and scored against the mask it
was traced from, so `IoU 0.9979 miss 0.12% excess 0.08%` is measured, not
assumed. `--no-verify` skips it. The three figures in `assets/source/people`
score 0.9979 / 0.9975 / 0.9977 with 188 / 177 / 177 anchors.

## PNG export

`src/lib/export/png.ts` serialises the live inline SVG, rasterises it through
`Image` + `canvas` at 2× and downloads the result. Because every glyph is inline
text and every shape is inline geometry, the canvas is never tainted. Verified
in Chromium at 2268×1200.

## SEO

- Server-rendered content on every indexable page; only the editor is client-side.
- Self-referencing canonicals, `robots` per page, `sitemap.xml` restricted to
  status-200 indexable pages, `robots.txt` that never blocks `/_next/`.
- Structured data: `WebApplication` + `FAQPage` on tools, `BreadcrumbList` on
  every page, `CollectionPage` on category pages, `Person`/`Thing` on profiles,
  `Article` on comparisons. No invented ratings, authors or prices.
- Ad slots are componentised and off by default (`NEXT_PUBLIC_ADS_ENABLED`).

## Environment

```
NEXT_PUBLIC_SITE_URL=https://seeheight.com   # canonical origin, no trailing slash
NEXT_PUBLIC_GA_ID=                            # GA4 measurement id
NEXT_PUBLIC_CLARITY_ID=                       # Microsoft Clarity project id
NEXT_PUBLIC_ADS_ENABLED=false                 # ads only after approval
NEXT_PUBLIC_ADS_CLIENT=ca-pub-...
```

Nothing secret belongs in a `NEXT_PUBLIC_` variable; the site has no server
secrets and no database.

## Deploy

Vercel: import the repo, set `NEXT_PUBLIC_SITE_URL` to the production origin,
build command `pnpm build`. After the first deploy, submit `/sitemap.xml` in
Search Console and check `/height-comparison/`, `/animal-size-comparison/` and
three entity pages with URL Inspection.

## Known limits

- Public-figure heights are reported values, not measurements.
- Dinosaur figures are estimates; the published range is shown on each page.
- Share URLs are capped at ~1.8 KB; there is no short-link service (by design).
- The horizontal canvas scrolls on narrow screens rather than shrinking text.
