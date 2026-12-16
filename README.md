# Wildrose Ad Library

**Learn cartoon, animation and demo ad styles. Make original work.**

The product is the reference ad’s **style and vibe**, applied to completely different content. Recipes should specify the visual language—composition, palette, lighting, rendering, typography, texture and mood, plus pacing and movement for video—then give instructions for creating an original subject, message and assets in that style. The source brand, script, claims and offer are not the template. Earlier strategy-first direction is superseded.

A Wildrose Automations library. The existing layout, typography and orange/black/white palette are preserved; the rose mark is the official asset from wildroseautomations.ca.

A buildless static gallery with 71 visually selected references: cartoons, animation, product/app demos and designed graphics, with no realistic-looking people. Formal proof of AI generation is not required. Original generation tools remain unknown unless sourced. Excluded entries and assets remain archived; the shared visual-review gate controls gallery, detail and customization access.

- `index.html` and `formula.html`: the same reference wall, with all published ads interleaved by brand and deep-linked detail guides. The introduction, lead-guide shelf and filter bar have been removed.
- `customize.html?ad=<slug>`: live recipe customization with highlighted substitutions, copying and text export.
- `data/ads.json`: source credits, dated evidence, media, slugs, style assignments, reference framing and per-ad `strategy` matching fields.
- `data/brands.json`: sourced business profiles and editorial matching context for the new brands.
- `data/research/`: candidate campaigns and Meta curation records; research candidates are not automatically public entries.
- `data/meta-api/`: weekly pull from Meta's official Ad Library API. `brands.json` lists the brands to watch; `queue.json` and `media/` hold pulled ads waiting for visual review. Nothing in this folder is shown on the site.
- `data/style-blueprints.json`: 71 per-reference style/vibe guides, prompts, four-step instructions and fidelity checks. This is the primary editorial product.
- `data/recipes.json`: 13 stored optional general production guides, with active public styles determined by the entries. Comic/cartoon (optional musical adaptation), Confession story and 3D animation each have 8 distinct production steps.
- `assets/app.js` and `assets/app.css`: shared static behavior and presentation. No API keys, account, build or paid generation service is used by the site.

## Run locally

```sh
python3 -m http.server 8097
```

Open **http://localhost:8097/**. Serve the directory over HTTP; the site fetches its structured JSON files. There is no build step.

## Verification

```sh
npm ci
npm test
```

The tests start their own local HTTP server and run Chrome with Playwright. Google Chrome must be installed; `PLAYWRIGHT_CHANNEL` can select another installed channel. Set `SITE_URL=https://jack108510.github.io/larine-ad-library/` to test the deployed site. Screenshots and acceptance notes are in [reports/verification.md](reports/verification.md).

Checks cover seed integrity, the wall-first homepage, legacy URLs, autoplay/pause/reduced motion, persistent poster fallback under blocked video playback, modal focus/Escape/deep links/prev-next, video controls, safe live substitution, source credit on copies and exports, and layouts at 1440, 768, 390 and 320 pixels.

## Find strategy and similar brands

The home page includes two browser-only discovery tools. The ad strategy matcher ranks published ads by shared terms across their editorial audience, problem, offer, hook, angle and style notes. The company matcher accepts a company name or website link. It searches the 35 brands represented in the library, opens that company’s credited ads when found, and shows related brands based on business-profile overlap. Unknown names can only match words present in library data. It does not crawl websites, call an AI service, send the query or save it. These are editorial keyword matches, not semantic analysis or evidence that a brand is successful. Both tools link into the credited reference guides.

## Add a source or a style

Add an entry to `data/ads.json` using an existing entry's schema and point `styleId` to a guide in `data/recipes.json`. Classify `contentType` and explicitly set `publication.status` to `published` after review. Influencer-led ads use `contentType: "influencer-led"` and remain hidden. App walkthroughs are eligible, including software walkthroughs; a creator credit alone never disqualifies an entry. Missing publication/classification stays unpublished. Include the actual brand, Page, creator where known, original source link, evidence read date, copies only when explicitly observed (otherwise `null`), and the stated start date. Never infer sales or ROAS from delivery signals. An unknown creator is omitted, not invented. No markup edit is needed for a new brand or style. For new entries include audience, problem, offer, buying motivation, hook, evidence shown, CTA, destination, adaptation and inspection scope under `strategy`. Keep source observations separate from editorial interpretations.

Guide text supports six named variables: `{{product}}`, `{{buyer}}`, `{{problem}}`, `{{tried}}`, `{{promise}}` and `{{cta}}`. User values are rendered as escaped text, not HTML. Credit is attached centrally to every copy and export.

## Evidence and limitations

- The public wall has 65 image references and four animated/cartoon videos. Excluded records and assets remain in the archive under the current visual eligibility rule. The three original influencer-led Creator entries remain hidden, including direct detail/customization URLs. New video candidates remain research-only pending full review.
- Activity and copy counts reflect dated observations, not live metrics. Unknown copy counts are `null` in data and omitted in the UI. Day counts compute from the stated start date; they do not prove uninterrupted delivery. Brands are interleaved for browsing, with observed copy count used only within a brand.
- The three cartoon sources are tagged Comic / cartoon. The Singing cartoon guide is explicitly a proposed original musical adaptation; the source audio has not been verified as singing. Customized output is labelled Untested.
- Recipes are reverse-engineered editorial instructions, not the advertiser's actual production files or promised performance. Transfer mechanics, not source characters, music, scripts, claims or assets.
- Suno/Kling budget components link to listed provider rates checked December 13, 2026. Hedra Character-3 availability/rates are not verified on its current public selector and are not assigned an invented price. Confirm model availability before a paid workflow.
- Submission is a front-end demonstration, clearly labelled: nothing is sent or stored. User customization values stay in the current page; no persistent storage or generation calls are made.

## Meta Ad Library API pull

`scripts/meta-api-pull.py` asks Meta's official Ad Library API (`ads_archive`) for each brand in `data/meta-api/brands.json` and adds ads it has not seen before to `data/meta-api/queue.json`, skipping anything already in `data/ads.json` or the queue. Each queued ad keeps its brand and page credit, its Meta Ad Library link, its delivery start date, its ad copy and platforms, and, where the snapshot page shows one, a still saved to `data/meta-api/media/<id>.jpg` (videos keep only a still).

- **Token:** in GitHub Actions, `scripts/meta-token.py` first asks the owner's key vault for the Meta token, using the repository secrets `VAULT_URL` and `VAULT_BROKER_KEY` and the repository variable `VAULT_TOKEN_PATH` (optional variables `VAULT_METHOD`, `VAULT_AUTH_HEADER`, `VAULT_AUTH_PREFIX` and `VAULT_TOKEN_FIELD` describe the vault's request and reply). If the vault isn't set up or fails, it falls back to the `META_AD_LIBRARY_TOKEN` secret. The token is masked in the log and passed to the pull as `META_AD_LIBRARY_TOKEN`; neither it nor the broker key is printed or written to the repo. With no source set, the workflow does nothing. Locally, set `META_AD_LIBRARY_TOKEN` yourself.
- **Schedule:** `.github/workflows/meta-api-pull.yml` runs every Monday at 13:00 UTC and can be started by hand from the Actions tab (optionally for one brand). It commits only `data/meta-api/`.
- **Review before publishing:** the API cannot tell whether an ad shows realistic-looking people and gives no style guide, so queued ads stay out of the gallery. Review each one under AGENTS.md, fill in `category`, `observedStyle`, `styleBlueprint` and `visualReview.realisticPeople: false`, put the approved entries in a selection file and run `scripts/import-style-batch.py` as for earlier batches.
- **Coverage:** the API returns ads about social issues, elections or politics anywhere, plus commercial ads delivered in the EU (kept for a year after their last impression). A commercial ad that ran only in the US or Canada is not returned, so US-focused brands may come back empty.
- **Limits:** Meta allows roughly 200 API calls an hour; the run stops at `maxGraphCallsPerRun` (150) and on any rate-limit reply, and picks up next week. `maxNewPerBrand` caps new ads per brand per run, and unreviewed ads older than `pruneUnreviewedAfterDays` are dropped with their stills.
- **Page IDs:** the first run searches by brand name and keeps only ads from the listed page names. When it finds an exact page match it saves that page's ID, and later runs search by page ID.
- **Terms:** Meta's documentation allows downloading a single ad's creative for analysis under its data storage terms.

```sh
META_AD_LIBRARY_TOKEN=... python3 scripts/meta-api-pull.py --brand Shopify --dry-run
```

## Media maintenance

`media-manifest.json` retains source IDs and download status. `python3 scripts/fetch-media.py` resumes compact public video downloads using yt-dlp and ffmpeg, preserves completed files, and keeps an 80 MB free-space reserve. `python3 scripts/sync-media.py` validates local media, makes missing posters and updates media availability in `data/ads.json`. All existing media remains credited to its owner.

GitHub Pages publishes the root of `main`. Exclude `node_modules` and scratch downloads from Git.

## Guide-first redesign — December 13, 2026

The homepage now opens directly on the credited reference wall. The earlier introduction and three-guide shelf were removed at the owner’s request. The main action opens a guide; there is no visual builder. Existing optional text substitution remains available at its direct URL and is described as substitution rather than completed production.

Every recipe is labelled **Written guide — not production-tested**. Each production step has explicit `inputs`, `output` and `handoff` fields alongside the existing instructions, prompt and quality check. Guides include a preparation list, a collapsible checklist and troubleshooting. The three lead recipes have not yet been used to complete paid-tool production tests. Short public styles have their own shot/layout plans; still offers are not assigned a four-shot video narrative.

Desktop guides place the reference beside a wider instruction pane. Phone layouts lead with instructions and provide jump links to the reference and back. Previews attach video sources only when visible and playback is allowed; paused/reduced-motion galleries retain posters without requesting every video.

See [redesign verification and screenshots](reports/redesign/verification.md).

## Tool recommendation evidence

`data/tool-evidence.json` stores provider capability summaries, the editorial reason for recommending a tool, limitations, primary-source URLs, documentation-review dates and optional test records. Steps reference these profiles using `toolRefs`; guides store `stylePriorities` and an optional `productionTest`. The guide and each applicable step expose the evidence levels and linked rationale. Full-guide copies/exports include the evidence. Individual prompt copies delimit recommendation notes and source credit from the actual generation prompt.

- **Documented:** the linked source supports the capability; this does not establish output quality for the style.
- **Tested by us:** a tool test must have a date, model/version, matching style ID, method and result URL. A test of another style does not promote the current recommendation.
- **Production-tested:** a guide must record a completed-ad result URL, date, tools/versions, actual USD spend, hands-on minutes and lessons. A complete record reveals the production evidence link in the guide.
- **Suggested · verify first:** the exact recommendation/model is not substantiated. Hedra Character-3 remains in this category; related Avatar documentation is not proof of Character-3 availability or singing quality.

The catalogued tool recommendations have not been promoted from their recorded documentation status. A separate [Kling consumer-app motion pilot](reports/style-pilot-01/video-test/README.md) records one real five-second generation costing 30 bonus credits. It is not a completed ad, a fal endpoint test, or a reliability comparison. Manual camera/interview/review steps and unnamed alternatives remain editorial advice. Do not populate test records from browser/protocol tests. Source evidence about Larine ad delivery remains separate from this tool evidence. See [tool-evidence verification](reports/tool-evidence/verification.md).

## Visual publication rule — clarified December 14, 2026

The owner’s clarification supersedes the earlier provenance-only restriction. `publication.status: published` and an approved `visualReview` are required. Eligible categories: cartoon, animation, product-demo, motion-graphic, graphic. `realisticPeople` must be explicitly false. Review the creative, including the timeline of mixed videos; record the actual inspection scope. Cartoon people are welcome; realistic people are excluded even when AI-generated. Formal creator disclosure is optional. Keep any claims about verified AI tools separate from visual eligibility. No realistic-people exception for professional actors or customer portraits.

## Reviewed style expansion — December 14, 2026

The latest batch adds 31 full-still references across nine new brands, plus a specific style guide for every public reference. One previously included drawing-hand reference was excluded after closer review. Totals after the Dec 15 video addition: 71 references, 25 brands, 65 images and six videos. Detail views lead with style/vibe, composition, palette, rendering, lighting, typography, texture, an original-content prompt, four build steps and three checks. Source messaging and general tools sit in optional collapsed sections. Production tools of the original advertiser are unknown; guides are not production-tested.

For a future reviewed batch, use `python3 scripts/import-style-batch.py --help`. The importer requires Python with Pillow and `--reviewed` after inspecting full stills under AGENTS.md. It validates source IDs, dates, credits, local assets, duplicate pixels and complete style fields before updating the static JSON files. These maintenance requirements are not needed to view the site.

See [expansion checks and local screenshots](reports/style-expansion-2/verification.md).

## Added CGI video references — December 15, 2026

Two six-second Old Spice videos were added from the existing Meta research capture: a toy-like holiday character reveal and a tropical CGI product tableau. Both were sampled every 0.5 seconds across their complete timelines (12 frames each); neither contains realistic-looking people. The source card was read Dec 14; visual review was completed Dec 15. Copy counts and generative-AI provenance remain unverified. The references are credited and have distinct original-content style guides. Contact sheets and notes: [video expansion report](reports/video-expansion-2026-12-15/README.md). The new local videos total about 0.5 MB.

On Dec 16, 2026, 45 full-still image references were added from ten more brands seen running on Meta Ad Library: Ramp, Mercury, Rippling, Lemonade, Magic Spoon, Chime, Squarespace, ClickUp, Shopify and Klarna. Each still was reviewed in full on its Meta card; ads showing real hands, faces or photographic people were left out. Each keeps its brand and page credit, its Meta Ad Library link, its observed start date and copy count where Meta showed one, a style guide, and editorial strategy notes. Totals after this batch: 116 references, 35 brands, 110 images and six videos. Stills are saved as images/batch3-<id>.jpg by `scripts/import-style-batch.py --batch style-expansion-3 --image-prefix batch3-`.

Later on Dec 16, 2026, 120 more full-still references were added to the same ten brands so each has a deeper set to compare, reviewed and credited the same way (real hands, faces, small profile photos and near-duplicates of stills already in the library were left out). References per brand now: Ramp 18, Mercury 18, Rippling 19, Lemonade 20, Magic Spoon 19, Chime 20, Squarespace 10, ClickUp 18, Shopify 18, Klarna 5. Totals after this batch: 236 references, 35 brands, 230 images and six videos. Stills are saved as images/batch4-<id>.jpg by `scripts/import-style-batch.py --batch style-expansion-4 --image-prefix batch4-`.

